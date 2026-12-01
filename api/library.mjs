import crypto from 'node:crypto';
import {
  ensureListenerRow,
  ensureSchema,
  fetchLibraryRevision,
  fetchLibrarySnapshot,
  getSql,
  normalizeTrackPayload,
  parseBody,
  sanitizeId,
  sanitizeText
} from './_db.mjs';
import { guardApiRequest } from './_security.mjs';

const MAX_BATCH_OPS = 50;

function makeShareCode(prefix) {
  return `${prefix}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

async function applySingleLibraryAction(sql, listenerId, action, body) {
  if (action === 'upsert_profile') {
    const displayName = sanitizeText(body.displayName, 60, 'Listener');
    const rawHandle = sanitizeText(body.handle, 32, displayName)
      .toLowerCase()
      .replace(/[^a-z0-9_]+/g, '');
    const handle = '@' + (rawHandle || 'listener');
    const bio = sanitizeText(body.bio, 240, '');
    await sql`
      UPDATE listeners
      SET display_name = ${displayName}, handle = ${handle}, bio = ${bio}, updated_at = NOW()
      WHERE listener_id = ${listenerId}
    `;
    return null;
  }

  if (action === 'toggle_favorite') {
    const track = normalizeTrackPayload(body.track);
    if (!track) {
      return { status: 400, error: 'Invalid track payload' };
    }
    if (body.forceState === false) {
      await sql`
        DELETE FROM favorites WHERE listener_id = ${listenerId} AND track_id = ${track.id}
      `;
      return null;
    }
    if (body.forceState !== true) {
      const existing = await sql`
        SELECT 1 FROM favorites WHERE listener_id = ${listenerId} AND track_id = ${track.id} LIMIT 1
      `;
      if (existing.length > 0) {
        await sql`
          DELETE FROM favorites WHERE listener_id = ${listenerId} AND track_id = ${track.id}
        `;
        return null;
      }
    }
    await sql`
      INSERT INTO favorites (
        listener_id, track_id, title, artist, album, duration, cover_url, genre, bpm, track_json
      )
      VALUES (
        ${listenerId}, ${track.id}, ${track.title}, ${track.artist}, ${track.album},
        ${track.duration}, ${track.coverUrl}, ${track.genre}, ${track.bpm}, ${JSON.stringify(track)}::jsonb
      )
      ON CONFLICT (listener_id, track_id) DO UPDATE SET
        title = EXCLUDED.title,
        artist = EXCLUDED.artist,
        album = EXCLUDED.album,
        cover_url = EXCLUDED.cover_url,
        track_json = EXCLUDED.track_json
    `;
    return null;
  }

  if (action === 'update_favorite_meta') {
    const trackId = sanitizeId(body.trackId, '', 120);
    if (!trackId) {
      return { status: 400, error: 'Missing trackId' };
    }
    const note = typeof body.note === 'string' ? sanitizeText(body.note, 500, '') : null;
    const hasPinned = typeof body.pinned === 'boolean';
    if (note !== null && hasPinned) {
      await sql`
        UPDATE favorites
        SET note = ${note}, pinned = ${body.pinned}
        WHERE listener_id = ${listenerId} AND track_id = ${trackId}
      `;
    } else if (note !== null) {
      await sql`
        UPDATE favorites
        SET note = ${note}
        WHERE listener_id = ${listenerId} AND track_id = ${trackId}
      `;
    } else if (hasPinned) {
      await sql`
        UPDATE favorites
        SET pinned = ${body.pinned}
        WHERE listener_id = ${listenerId} AND track_id = ${trackId}
      `;
    }
    return null;
  }

  if (action === 'create_album') {
    const name = sanitizeText(body.name, 80);
    if (!name) {
      return { status: 400, error: 'Album name is required' };
    }
    const description = sanitizeText(body.description, 240, '');
    const isPublic = body.isPublic !== false;
    const requestedAlbumId = sanitizeId(body.albumId, '', 96);
    const albumId = /^alb_[a-z0-9_]{6,80}$/i.test(requestedAlbumId)
      ? requestedAlbumId
      : `alb_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
    const requestedShareCode = sanitizeId(body.shareCode, '', 24).toUpperCase();
    const shareCode = /^ALB-[A-Z0-9]{4,12}$/.test(requestedShareCode)
      ? requestedShareCode
      : makeShareCode('ALB');
    const initialTrack = body.initialTrack ? normalizeTrackPayload(body.initialTrack) : null;
    const coverUrl = sanitizeText(body.coverUrl, 1000, initialTrack?.coverUrl || '');

    await sql`
      INSERT INTO albums (id, listener_id, name, description, cover_url, share_code, is_public)
      VALUES (${albumId}, ${listenerId}, ${name}, ${description}, ${coverUrl}, ${shareCode}, ${isPublic})
      ON CONFLICT (id) DO NOTHING
    `;

    if (initialTrack) {
      await sql`
        INSERT INTO album_tracks (album_id, track_id, position, track_json)
        VALUES (${albumId}, ${initialTrack.id}, 0, ${JSON.stringify(initialTrack)}::jsonb)
        ON CONFLICT (album_id, track_id) DO NOTHING
      `;
    }
    return null;
  }

  if (action === 'rename_album') {
    const albumId = sanitizeId(body.albumId, '', 96);
    const name = sanitizeText(body.name, 80);
    const description = sanitizeText(body.description, 240, '');
    if (!albumId || !name) {
      return { status: 400, error: 'Missing albumId or name' };
    }
    await sql`
      UPDATE albums
      SET name = ${name}, description = ${description}, updated_at = NOW()
      WHERE id = ${albumId} AND listener_id = ${listenerId}
    `;
    return null;
  }

  if (action === 'delete_album') {
    const albumId = sanitizeId(body.albumId, '', 96);
    if (!albumId) {
      return { status: 400, error: 'Missing albumId' };
    }
    await sql`DELETE FROM albums WHERE id = ${albumId} AND listener_id = ${listenerId}`;
    return null;
  }

  if (action === 'add_to_album') {
    const albumId = sanitizeId(body.albumId, '', 96);
    const track = normalizeTrackPayload(body.track);
    if (!albumId || !track) {
      return { status: 400, error: 'Missing albumId or valid track' };
    }
    const owned = await sql`
      SELECT id, cover_url FROM albums WHERE id = ${albumId} AND listener_id = ${listenerId} LIMIT 1
    `;
    if (owned.length === 0) {
      return { status: 404, error: 'Album not found' };
    }
    const posRow = await sql`
      SELECT COALESCE(MAX(position), -1)::int AS max_pos FROM album_tracks WHERE album_id = ${albumId}
    `;
    const nextPos = Number(posRow[0]?.max_pos ?? -1) + 1;

    await sql`
      INSERT INTO album_tracks (album_id, track_id, position, track_json)
      VALUES (${albumId}, ${track.id}, ${nextPos}, ${JSON.stringify(track)}::jsonb)
      ON CONFLICT (album_id, track_id) DO NOTHING
    `;
    if (!owned[0].cover_url && track.coverUrl) {
      await sql`
        UPDATE albums SET cover_url = ${track.coverUrl}, updated_at = NOW() WHERE id = ${albumId}
      `;
    } else {
      await sql`UPDATE albums SET updated_at = NOW() WHERE id = ${albumId}`;
    }
    return null;
  }

  if (action === 'remove_from_album') {
    const albumId = sanitizeId(body.albumId, '', 96);
    const trackId = sanitizeId(body.trackId, '', 120);
    if (!albumId || !trackId) {
      return { status: 400, error: 'Missing albumId or trackId' };
    }
    const owned = await sql`
      SELECT id FROM albums WHERE id = ${albumId} AND listener_id = ${listenerId} LIMIT 1
    `;
    if (owned.length === 0) {
      return { status: 404, error: 'Album not found' };
    }
    await sql`DELETE FROM album_tracks WHERE album_id = ${albumId} AND track_id = ${trackId}`;
    await sql`UPDATE albums SET updated_at = NOW() WHERE id = ${albumId}`;
    return null;
  }

  if (action === 'toggle_follow_artist') {
    const artistName = sanitizeText(body.artistName, 120);
    const genre = sanitizeText(body.genre, 64, 'Pop');
    if (!artistName) {
      return { status: 400, error: 'Missing artistName' };
    }
    if (body.forceState === false) {
      await sql`
        DELETE FROM followed_artists WHERE listener_id = ${listenerId} AND artist_name = ${artistName}
      `;
      return null;
    }
    if (body.forceState !== true) {
      const existing = await sql`
        SELECT 1 FROM followed_artists WHERE listener_id = ${listenerId} AND artist_name = ${artistName} LIMIT 1
      `;
      if (existing.length > 0) {
        await sql`
          DELETE FROM followed_artists WHERE listener_id = ${listenerId} AND artist_name = ${artistName}
        `;
        return null;
      }
    }
    await sql`
      INSERT INTO followed_artists (listener_id, artist_name, genre)
      VALUES (${listenerId}, ${artistName}, ${genre})
      ON CONFLICT (listener_id, artist_name) DO NOTHING
    `;
    return null;
  }

  if (action === 'record_play') {
    const track = normalizeTrackPayload(body.track);
    if (!track) {
      return { status: 400, error: 'Invalid track payload' };
    }
    await sql`
      INSERT INTO play_history (listener_id, track_id, title, artist, genre, duration, track_json)
      VALUES (${listenerId}, ${track.id}, ${track.title}, ${track.artist}, ${track.genre}, ${track.duration}, ${JSON.stringify(track)}::jsonb)
    `;
    return null;
  }

  if (action === 'clear_history') {
    await sql`DELETE FROM play_history WHERE listener_id = ${listenerId}`;
    return null;
  }

  if (action === 'record_search') {
    const q = sanitizeText(body.query, 120);
    const mode = body.mode === 'albums' ? 'albums' : 'songs';
    const matchedTrack = body.track ? normalizeTrackPayload(body.track) : null;
    if (!q && !matchedTrack) {
      return { status: 400, error: 'Search query or track required' };
    }
    const finalQuery = q || `${matchedTrack.title} ${matchedTrack.artist}`.slice(0, 120);
    if (matchedTrack) {
      await sql`
        DELETE FROM search_history
        WHERE listener_id = ${listenerId} AND track_json->>'id' = ${matchedTrack.id}
      `;
    } else {
      await sql`
        DELETE FROM search_history
        WHERE listener_id = ${listenerId} AND LOWER(query) = LOWER(${finalQuery}) AND mode = ${mode} AND track_json IS NULL
      `;
    }
    await sql`
      INSERT INTO search_history (listener_id, query, mode, track_json)
      VALUES (${listenerId}, ${finalQuery}, ${mode}, ${matchedTrack ? JSON.stringify(matchedTrack) : null}::jsonb)
    `;
    return null;
  }

  if (action === 'delete_search_item') {
    const itemId = sanitizeId(body.id, '', 48);
    const query = sanitizeText(body.query, 120, '');
    if (itemId && /^\d+$/.test(itemId)) {
      await sql`DELETE FROM search_history WHERE listener_id = ${listenerId} AND id = ${Number(itemId)}`;
    } else if (query) {
      await sql`DELETE FROM search_history WHERE listener_id = ${listenerId} AND LOWER(query) = LOWER(${query})`;
    }
    return null;
  }

  if (action === 'clear_search_history') {
    await sql`DELETE FROM search_history WHERE listener_id = ${listenerId}`;
    return null;
  }

  if (action === 'sync_local_state') {
    const localFavs = Array.isArray(body.favorites) ? body.favorites.slice(0, 200) : [];
    const favRecords = [];
    for (const rawTrack of localFavs) {
      const track = normalizeTrackPayload(rawTrack);
      if (!track) continue;
      favRecords.push({
        track_id: track.id,
        title: track.title,
        artist: track.artist,
        album: track.album,
        duration: track.duration,
        cover_url: track.coverUrl,
        genre: track.genre,
        bpm: track.bpm,
        track_json: track
      });
    }
    if (favRecords.length > 0) {
      await sql`
        INSERT INTO favorites (
          listener_id, track_id, title, artist, album, duration, cover_url, genre, bpm, track_json
        )
        SELECT
          ${listenerId},
          r.track_id,
          r.title,
          r.artist,
          r.album,
          r.duration,
          r.cover_url,
          r.genre,
          r.bpm,
          r.track_json
        FROM jsonb_to_recordset(${JSON.stringify(favRecords)}::jsonb) AS r(
          track_id TEXT,
          title TEXT,
          artist TEXT,
          album TEXT,
          duration INT,
          cover_url TEXT,
          genre TEXT,
          bpm INT,
          track_json JSONB
        )
        ON CONFLICT (listener_id, track_id) DO NOTHING
      `;
    }

    const localAlbums = Array.isArray(body.albums) ? body.albums.slice(0, 30) : [];
    const albumRowsToInsert = [];
    const albumTrackRowsToInsert = [];
    for (const alb of localAlbums) {
      const albId = sanitizeId(alb?.id, '', 96);
      const albName = sanitizeText(alb?.name, 80);
      if (!albId || !albName) continue;
      const requestedShare = sanitizeId(alb?.shareCode, '', 24).toUpperCase();
      const shareCode = /^ALB-[A-Z0-9]{4,12}$/.test(requestedShare)
        ? requestedShare
        : makeShareCode('ALB');
      const albTracks = Array.isArray(alb?.tracks) ? alb.tracks.slice(0, 60) : [];
      const firstCover = String(albTracks[0]?.coverUrl || '').slice(0, 1000);
      albumRowsToInsert.push({
        id: albId,
        name: albName,
        description: sanitizeText(alb?.description, 240, ''),
        cover_url: firstCover,
        share_code: shareCode
      });
      for (let i = 0; i < albTracks.length; i += 1) {
        const t = normalizeTrackPayload(albTracks[i]);
        if (!t) continue;
        albumTrackRowsToInsert.push({
          album_id: albId,
          track_id: t.id,
          position: i,
          track_json: t
        });
      }
    }
    if (albumRowsToInsert.length > 0) {
      await sql`
        INSERT INTO albums (id, listener_id, name, description, cover_url, share_code, is_public)
        SELECT
          r.id,
          ${listenerId},
          r.name,
          r.description,
          r.cover_url,
          r.share_code,
          TRUE
        FROM jsonb_to_recordset(${JSON.stringify(albumRowsToInsert)}::jsonb) AS r(
          id TEXT,
          name TEXT,
          description TEXT,
          cover_url TEXT,
          share_code TEXT
        )
        ON CONFLICT (id) DO NOTHING
      `;
    }
    if (albumTrackRowsToInsert.length > 0) {
      await sql`
        INSERT INTO album_tracks (album_id, track_id, position, track_json)
        SELECT
          r.album_id,
          r.track_id,
          r.position,
          r.track_json
        FROM jsonb_to_recordset(${JSON.stringify(albumTrackRowsToInsert)}::jsonb) AS r(
          album_id TEXT,
          track_id TEXT,
          position INT,
          track_json JSONB
        )
        ON CONFLICT (album_id, track_id) DO NOTHING
      `;
    }
    return null;
  }

  return { status: 400, error: 'Unknown action' };
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (!guardApiRequest(req, res, { allowedMethods: ['GET', 'POST', 'OPTIONS'] })) {
    return;
  }

  const sql = getSql();
  if (!sql) {
    res.status(503).json({ connected: false, error: 'Database not configured' });
    return;
  }

  try {
    await ensureSchema(sql);

    if (req.method === 'GET') {
      const listenerId = sanitizeId(req.query?.listenerId, '', 96);
      if (!listenerId) {
        res.status(400).json({ error: 'Missing listenerId' });
        return;
      }
      const clientRev = sanitizeText(req.query?.rev, 120, '');
      if (clientRev) {
        const currentRev = await fetchLibraryRevision(sql, listenerId);
        if (currentRev && currentRev === clientRev) {
          res.status(200).json({
            connected: true,
            database: 'neon-postgres',
            unchanged: true,
            rev: currentRev
          });
          return;
        }
      }
      const snapshot = await fetchLibrarySnapshot(sql, listenerId);
      res.status(200).json(snapshot);
      return;
    }

    const body = await parseBody(req);
    const listenerId = sanitizeId(body.listenerId, '', 96);
    const action = sanitizeText(body.action, 48);
    if (!listenerId || !action) {
      res.status(400).json({ error: 'Missing listenerId or action' });
      return;
    }

    await ensureListenerRow(sql, listenerId, body.displayName || 'Listener');

    if (action === 'batch_ops') {
      if (!Array.isArray(body.ops) || body.ops.length > MAX_BATCH_OPS) {
        res.status(400).json({ error: `ops must be an array of at most ${MAX_BATCH_OPS} items` });
        return;
      }
      let applied = 0;
      for (const rawOp of body.ops) {
        if (!rawOp || typeof rawOp !== 'object') continue;
        const opAction = sanitizeText(rawOp.action, 48);
        if (!opAction || opAction === 'batch_ops') continue;
        const opPayload = rawOp.payload && typeof rawOp.payload === 'object' ? rawOp.payload : {};
        const opErr = await applySingleLibraryAction(sql, listenerId, opAction, opPayload);
        if (!opErr) {
          applied += 1;
        }
      }
      if (applied > 0) {
        await sql`UPDATE listeners SET updated_at = NOW() WHERE listener_id = ${listenerId}`;
      }
      if (body.lightweight === true) {
        const rev = await fetchLibraryRevision(sql, listenerId);
        res.status(200).json({ ok: true, connected: true, database: 'neon-postgres', lightweight: true, applied, rev });
        return;
      }
      const snapshot = await fetchLibrarySnapshot(sql, listenerId);
      res.status(200).json(snapshot);
      return;
    }

    const err = await applySingleLibraryAction(sql, listenerId, action, body);
    if (err) {
      res.status(err.status).json({ error: err.error });
      return;
    }

    await sql`UPDATE listeners SET updated_at = NOW() WHERE listener_id = ${listenerId}`;

    if (body.lightweight === true) {
      const rev = await fetchLibraryRevision(sql, listenerId);
      res.status(200).json({ ok: true, connected: true, database: 'neon-postgres', lightweight: true, rev });
      return;
    }

    const snapshot = await fetchLibrarySnapshot(sql, listenerId);
    res.status(200).json(snapshot);
  } catch {
    res.status(500).json({ connected: false, error: 'Library operation failed' });
  }
}
