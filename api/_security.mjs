import { createHash, createHmac, timingSafeEqual } from 'node:crypto';

const BOT_UA_RE =
  /\b(curl|wget|python-requests|python-urllib|go-http-client|scrapy|nikto|sqlmap|nmap|masscan|zgrab|censys|shodan|nuclei|wpscan|dirbuster|gobuster|ffuf|httpx|ahrefsbot|semrushbot|mj12bot|dotbot|petalbot|bytespider|gptbot|claudebot|bingbot|googlebot|yandexbot|baiduspider|duckduckbot|facebookexternalhit|twitterbot|slurp|sogou|exabot|ia_archiver|crawler|spider)\b/i;

export function isAllowedOrigin(origin, host) {
  if (!origin || typeof origin !== 'string') return true;
  const trimmed = origin.trim();
  if (!trimmed) return true;

  if (host && typeof host === 'string') {
    const cleanHost = host.trim().toLowerCase();
    const lowOrigin = trimmed.toLowerCase();
    if (lowOrigin === `https://${cleanHost}` || lowOrigin === `http://${cleanHost}`) {
      return true;
    }
  }

  if (trimmed === 'https://sonacast-ten.vercel.app') return true;
  if (/^https:\/\/sonacast-[a-z0-9-]+\.vercel\.app$/i.test(trimmed)) return true;
  if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(trimmed)) return true;
  return false;
}

export function guardApiRequest(req, res, opts = {}) {
  const allowedMethods = Array.isArray(opts.allowedMethods) && opts.allowedMethods.length > 0
    ? opts.allowedMethods
    : ['GET', 'POST', 'OPTIONS'];

  const method = String(req?.method || 'GET').toUpperCase();
  if (!allowedMethods.includes(method)) {
    res.status(405).json({ ok: false, error: 'Method not allowed' });
    return false;
  }

  const origin = req?.headers?.origin ? String(req.headers.origin) : '';
  const referer = req?.headers?.referer ? String(req.headers.referer) : '';
  const host = req?.headers?.host ? String(req.headers.host) : '';
  if (origin) {
    if (!isAllowedOrigin(origin, host)) {
      res.status(403).json({ ok: false, error: 'Origin not allowed' });
      return false;
    }
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Access-Control-Allow-Methods', allowedMethods.join(', '));
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  } else if (referer) {
    try {
      const refOrigin = new URL(referer).origin;
      if (!isAllowedOrigin(refOrigin, host)) {
        res.status(403).json({ ok: false, error: 'Referer origin not allowed' });
        return false;
      }
    } catch {
      res.status(403).json({ ok: false, error: 'Invalid Referer header' });
      return false;
    }
  }

  if (method === 'OPTIONS') {
    res.status(204).end();
    return false;
  }

  const secFetchSite = String(req?.headers?.['sec-fetch-site'] || '').trim().toLowerCase();
  if (secFetchSite === 'cross-site') {
    res.status(403).json({ ok: false, error: 'Cross-site API requests are blocked' });
    return false;
  }

  const ua = String(req?.headers?.['user-agent'] || '').trim();
  if (!ua || ua.length < 6) {
    res.status(403).json({ ok: false, error: 'Forbidden client' });
    return false;
  }
  if (BOT_UA_RE.test(ua)) {
    res.status(403).json({ ok: false, error: 'Automated requests are not allowed on API endpoints' });
    return false;
  }

  return true;
}

function getSigningKey() {
  const raw =
    process.env.SESSION_SIGNING_SECRET ||
    process.env.PRIVY_APP_SECRET ||
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    '';
  if (!raw || typeof raw !== 'string') return null;
  return createHash('sha256').update(`sonacast-session-hmac-v1:${raw}`).digest();
}

export function createSignedSessionToken(publicUser, maxAgeSeconds = 60 * 60 * 24 * 30) {
  const key = getSigningKey();
  if (!key || !publicUser?.id || !publicUser?.listenerId) return null;

  const nowSec = Math.floor(Date.now() / 1000);
  const ttl = Math.max(60, Math.round(Number(maxAgeSeconds) || 60 * 60 * 24 * 30));
  const payload = {
    v: 1,
    id: String(publicUser.id),
    email: String(publicUser.email || ''),
    displayName: String(publicUser.displayName || 'Listener'),
    listenerId: String(publicUser.listenerId),
    authProvider: String(publicUser.authProvider || 'email'),
    ...(publicUser.privyDid ? { privyDid: String(publicUser.privyDid) } : {}),
    ...(publicUser.embeddedSolanaWallet
      ? { embeddedSolanaWallet: String(publicUser.embeddedSolanaWallet) }
      : {}),
    createdAt: Number(publicUser.createdAt) || Date.now(),
    ...(publicUser.lastLoginAt ? { lastLoginAt: Number(publicUser.lastLoginAt) } : {}),
    iat: nowSec,
    exp: nowSec + ttl
  };

  const body = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const data = `sc1.${body}`;
  const sig = createHmac('sha256', key).update(data).digest('base64url');
  return `${data}.${sig}`;
}

export function verifySignedSessionToken(rawToken) {
  if (typeof rawToken !== 'string' || !rawToken.startsWith('sc1.')) {
    return { valid: false, expired: false };
  }
  const parts = rawToken.split('.');
  if (parts.length !== 3) {
    return { valid: false, expired: false };
  }
  const [prefix, body, sig] = parts;
  if (prefix !== 'sc1' || !body || !sig) {
    return { valid: false, expired: false };
  }

  const key = getSigningKey();
  if (!key) {
    return { valid: false, expired: false };
  }

  const expectedSig = createHmac('sha256', key).update(`${prefix}.${body}`).digest('base64url');
  const sigBuf = Buffer.from(sig, 'utf8');
  const expBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expBuf.length || !timingSafeEqual(sigBuf, expBuf)) {
    return { valid: false, expired: false };
  }

  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (!parsed || parsed.v !== 1 || !parsed.id || !parsed.listenerId) {
      return { valid: false, expired: false };
    }
    const nowSec = Math.floor(Date.now() / 1000);
    if (typeof parsed.exp !== 'number' || parsed.exp <= nowSec) {
      return { valid: false, expired: true };
    }
    return {
      valid: true,
      expired: false,
      exp: parsed.exp,
      user: {
        id: String(parsed.id),
        email: String(parsed.email || ''),
        displayName: String(parsed.displayName || 'Listener'),
        listenerId: String(parsed.listenerId),
        authProvider: String(parsed.authProvider || 'email'),
        ...(parsed.privyDid ? { privyDid: String(parsed.privyDid) } : {}),
        ...(parsed.embeddedSolanaWallet
          ? { embeddedSolanaWallet: String(parsed.embeddedSolanaWallet) }
          : {}),
        createdAt: Number(parsed.createdAt) || Date.now(),
        ...(parsed.lastLoginAt ? { lastLoginAt: Number(parsed.lastLoginAt) } : {})
      }
    };
  } catch {
    return { valid: false, expired: false };
  }
}
