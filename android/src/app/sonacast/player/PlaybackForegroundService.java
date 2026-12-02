package app.sonacast.player;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.drawable.Icon;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioFormat;
import android.media.AudioManager;
import android.media.AudioTrack;
import android.media.MediaMetadata;
import android.media.session.MediaSession;
import android.media.session.PlaybackState;
import android.net.wifi.WifiManager;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import android.os.SystemClock;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * High-priority Android foreground media service holding:
 * 1. FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK persistent lockscreen notification + MediaSession
 * 2. AudioManager AUDIOFOCUS_GAIN (USAGE_MEDIA / CONTENT_TYPE_MUSIC) with transient call handling
 * 3. Zero-amplitude MODE_STATIC AudioTrack keepalive in AudioFlinger (0% Java CPU) so Android 12-15
 *    App Freezer and OEM killers never freeze or mute the Chromium WebView audio renderer
 * 4. Partial CPU WakeLock + WifiLock held strictly while playing
 */
public class PlaybackForegroundService extends Service {
    public static final String CHANNEL_ID = "sonacast_playback_channel";
    public static final int NOTIFICATION_ID = 2025;

    public static final String ACTION_UPDATE = "app.sonacast.player.ACTION_UPDATE";
    public static final String ACTION_PREV = "app.sonacast.player.ACTION_PREV";
    public static final String ACTION_TOGGLE = "app.sonacast.player.ACTION_TOGGLE";
    public static final String ACTION_NEXT = "app.sonacast.player.ACTION_NEXT";
    public static final String ACTION_STOP = "app.sonacast.player.ACTION_STOP";

    public static final String EXTRA_TITLE = "title";
    public static final String EXTRA_ARTIST = "artist";
    public static final String EXTRA_COVER_URL = "coverUrl";
    public static final String EXTRA_PLAYING = "playing";
    public static final String EXTRA_LOW_CPU = "lowCpu";
    public static final String EXTRA_DURATION_MS = "durationMs";
    public static final String EXTRA_POSITION_MS = "positionMs";

    public interface MediaActionListener {
        void onMediaAction(String action);
    }

    private static volatile MediaActionListener actionListener;
    private static final Handler MAIN_HANDLER = new Handler(Looper.getMainLooper());

    public static void setMediaActionListener(MediaActionListener listener) {
        actionListener = listener;
    }

    private MediaSession mediaSession;
    private PowerManager.WakeLock wakeLock;
    private WifiManager.WifiLock wifiLock;
    private NotificationManager notificationManager;
    private AudioManager audioManager;
    private AudioFocusRequest audioFocusRequest;
    private boolean hasAudioFocus = false;
    private boolean pausedByTransientFocusLoss = false;
    private AudioTrack silentKeepaliveTrack;

    private String currentTitle = "Sonacast";
    private String currentArtist = "24/7 Audio Stream";
    private String currentCoverUrl = "";
    private Bitmap currentCoverBitmap = null;
    private boolean currentPlaying = false;
    private boolean currentLowCpu = false;
    private long currentDurationMs = 0L;
    private long currentPositionMs = -1L;
    private long currentPositionBaseElapsedMs = 0L;
    private boolean foregroundStarted = false;
    private final ExecutorService artExecutor = Executors.newSingleThreadExecutor();
    private final Map<String, Bitmap> artCache = new LinkedHashMap<String, Bitmap>(12, 0.75f, true) {
        @Override
        protected boolean removeEldestEntry(Map.Entry<String, Bitmap> eldest) {
            return size() > 8;
        }
    };

    private final AudioManager.OnAudioFocusChangeListener focusChangeListener =
        new AudioManager.OnAudioFocusChangeListener() {
            @Override
            public void onAudioFocusChange(int focusChange) {
                if (focusChange == AudioManager.AUDIOFOCUS_LOSS) {
                    hasAudioFocus = false;
                    pausedByTransientFocusLoss = false;
                    if (currentPlaying) {
                        dispatchToWebView("pause");
                    }
                } else if (focusChange == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT) {
                    if (currentPlaying) {
                        pausedByTransientFocusLoss = true;
                        dispatchToWebView("pause");
                    }
                } else if (focusChange == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT_CAN_DUCK) {
                    // Keep playback uninterrupted during brief notification sounds
                } else if (focusChange == AudioManager.AUDIOFOCUS_GAIN) {
                    hasAudioFocus = true;
                    if (pausedByTransientFocusLoss) {
                        pausedByTransientFocusLoss = false;
                        dispatchToWebView("play");
                    }
                }
            }
        };

    @Override
    public void onCreate() {
        super.onCreate();
        notificationManager = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        audioManager = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
        createNotificationChannel();

        PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
        if (pm != null) {
            wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "sonacast:playback_wakelock");
            wakeLock.setReferenceCounted(false);
        }

        WifiManager wm = (WifiManager) getApplicationContext().getSystemService(Context.WIFI_SERVICE);
        if (wm != null) {
            int wifiMode = Build.VERSION.SDK_INT >= 29
                ? WifiManager.WIFI_MODE_FULL_LOW_LATENCY
                : WifiManager.WIFI_MODE_FULL_HIGH_PERF;
            wifiLock = wm.createWifiLock(wifiMode, "sonacast:playback_wifilock");
            wifiLock.setReferenceCounted(false);
        }

        mediaSession = new MediaSession(this, "SonacastMediaSession");
        mediaSession.setFlags(
            MediaSession.FLAG_HANDLES_MEDIA_BUTTONS | MediaSession.FLAG_HANDLES_TRANSPORT_CONTROLS
        );
        mediaSession.setCallback(new MediaSession.Callback() {
            @Override
            public void onPlay() {
                dispatchToWebView("play");
            }

            @Override
            public void onPause() {
                dispatchToWebView("pause");
            }

            @Override
            public void onSkipToNext() {
                dispatchToWebView("next");
            }

            @Override
            public void onSkipToPrevious() {
                dispatchToWebView("prev");
            }

            @Override
            public void onStop() {
                dispatchToWebView("pause");
            }

            @Override
            public void onSeekTo(long pos) {
                dispatchToWebView("seek:" + Math.max(0L, pos));
            }
        });
        mediaSession.setActive(true);
    }

    private void createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && notificationManager != null) {
            NotificationChannel channel = new NotificationChannel(
                CHANNEL_ID,
                "Sonacast Background Audio",
                NotificationManager.IMPORTANCE_LOW
            );
            channel.setDescription("Keeps full-length playback active 24/7 in background and screen-off");
            channel.setShowBadge(false);
            notificationManager.createNotificationChannel(channel);
        }
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent != null) {
            String action = intent.getAction();
            if (ACTION_PREV.equals(action)) {
                dispatchToWebView("prev");
            } else if (ACTION_TOGGLE.equals(action)) {
                dispatchToWebView("toggle");
            } else if (ACTION_NEXT.equals(action)) {
                dispatchToWebView("next");
            } else if (ACTION_STOP.equals(action)) {
                dispatchToWebView("pause");
                stopSilentAudioFlingerKeepalive();
                abandonAudioFocus();
                releaseLocks();
                foregroundStarted = false;
                stopForeground(true);
                stopSelf();
                return START_NOT_STICKY;
            } else if (ACTION_UPDATE.equals(action)) {
                String t = intent.getStringExtra(EXTRA_TITLE);
                String a = intent.getStringExtra(EXTRA_ARTIST);
                String cover = intent.getStringExtra(EXTRA_COVER_URL);
                if (t != null && !t.isEmpty()) currentTitle = t;
                if (a != null && !a.isEmpty()) currentArtist = a;
                currentPlaying = intent.getBooleanExtra(EXTRA_PLAYING, false);
                currentLowCpu = intent.getBooleanExtra(EXTRA_LOW_CPU, false);
                long dur = intent.getLongExtra(EXTRA_DURATION_MS, 0L);
                if (dur > 0L) currentDurationMs = dur;
                long pos = intent.getLongExtra(EXTRA_POSITION_MS, -1L);
                if (pos >= 0L) {
                    currentPositionMs = pos;
                    currentPositionBaseElapsedMs = SystemClock.elapsedRealtime();
                }
                if (cover == null || cover.trim().isEmpty()) {
                    currentCoverUrl = "";
                    currentCoverBitmap = null;
                } else if (!cover.equals(currentCoverUrl) || currentCoverBitmap == null || currentCoverBitmap.isRecycled()) {
                    if (!cover.equals(currentCoverUrl)) {
                        currentCoverUrl = cover;
                        currentCoverBitmap = null;
                    }
                    loadCoverArtAsync(cover);
                }
            }
        }

        if (currentPlaying) {
            pausedByTransientFocusLoss = false;
            acquireLocks();
            requestAudioFocus();
            startSilentAudioFlingerKeepalive();
        } else {
            stopSilentAudioFlingerKeepalive();
            if (!pausedByTransientFocusLoss) {
                abandonAudioFocus();
            }
            releaseLocks();
        }

        updateMediaSessionState();
        Notification notification = buildMediaNotification();

        if (!foregroundStarted) {
            foregroundStarted = true;
            if (Build.VERSION.SDK_INT >= 29) {
                startForeground(
                    NOTIFICATION_ID,
                    notification,
                    ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK
                );
            } else {
                startForeground(NOTIFICATION_ID, notification);
            }
        } else if (notificationManager != null) {
            notificationManager.notify(NOTIFICATION_ID, notification);
        }

        return START_STICKY;
    }

    private void requestAudioFocus() {
        if (audioManager == null || hasAudioFocus) return;
        try {
            if (Build.VERSION.SDK_INT >= 26) {
                AudioAttributes attrs = new AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_MEDIA)
                    .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                    .build();
                audioFocusRequest = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN)
                    .setAudioAttributes(attrs)
                    .setAcceptsDelayedFocusGain(true)
                    .setWillPauseWhenDucked(false)
                    .setOnAudioFocusChangeListener(focusChangeListener, MAIN_HANDLER)
                    .build();
                int res = audioManager.requestAudioFocus(audioFocusRequest);
                hasAudioFocus = (res == AudioManager.AUDIOFOCUS_REQUEST_GRANTED);
            } else {
                @SuppressWarnings("deprecation")
                int res = audioManager.requestAudioFocus(
                    focusChangeListener,
                    AudioManager.STREAM_MUSIC,
                    AudioManager.AUDIOFOCUS_GAIN
                );
                hasAudioFocus = (res == AudioManager.AUDIOFOCUS_REQUEST_GRANTED);
            }
        } catch (Throwable ignored) {
            // Best-effort focus request
        }
    }

    private void abandonAudioFocus() {
        if (audioManager == null || !hasAudioFocus) return;
        try {
            if (Build.VERSION.SDK_INT >= 26 && audioFocusRequest != null) {
                audioManager.abandonAudioFocusRequest(audioFocusRequest);
            } else {
                @SuppressWarnings("deprecation")
                int ignored = audioManager.abandonAudioFocus(focusChangeListener);
            }
        } catch (Throwable ignored) {
            // Ignore cleanup errors
        } finally {
            hasAudioFocus = false;
        }
    }

    private void startSilentAudioFlingerKeepalive() {
        try {
            if (silentKeepaliveTrack != null) {
                if (silentKeepaliveTrack.getPlayState() != AudioTrack.PLAYSTATE_PLAYING) {
                    silentKeepaliveTrack.play();
                }
                return;
            }
            final int sampleRate = 48000;
            final int frameCount = 4800; // 100ms zero-amplitude static PCM loop at native mixer rate
            final int byteCount = frameCount * 2;
            byte[] silence = new byte[byteCount];
            AudioAttributes attrs = new AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_MEDIA)
                .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                .build();
            AudioFormat fmt = new AudioFormat.Builder()
                .setEncoding(AudioFormat.ENCODING_PCM_16BIT)
                .setSampleRate(sampleRate)
                .setChannelMask(AudioFormat.CHANNEL_OUT_MONO)
                .build();
            AudioTrack.Builder trackBuilder = new AudioTrack.Builder()
                .setAudioAttributes(attrs)
                .setAudioFormat(fmt)
                .setTransferMode(AudioTrack.MODE_STATIC)
                .setBufferSizeInBytes(byteCount);
            if (Build.VERSION.SDK_INT >= 26) {
                trackBuilder.setPerformanceMode(AudioTrack.PERFORMANCE_MODE_POWER_SAVING);
            }
            AudioTrack track = trackBuilder.build();
            track.write(silence, 0, silence.length);
            track.setLoopPoints(0, frameCount, -1);
            track.setVolume(0.0f);
            track.play();
            silentKeepaliveTrack = track;
        } catch (Throwable ignored) {
            // Keep service running even if AudioTrack cannot initialize on an unusual device
        }
    }

    private void stopSilentAudioFlingerKeepalive() {
        AudioTrack track = silentKeepaliveTrack;
        silentKeepaliveTrack = null;
        if (track != null) {
            try {
                track.pause();
                track.stop();
                track.release();
            } catch (Throwable ignored) {
                // Ignore AudioTrack release errors
            }
        }
    }

    private void dispatchToWebView(final String action) {
        MAIN_HANDLER.post(new Runnable() {
            @Override
            public void run() {
                MediaActionListener listener = actionListener;
                if (listener != null) {
                    listener.onMediaAction(action);
                }
            }
        });
    }

    private void acquireLocks() {
        if (wakeLock != null && !wakeLock.isHeld()) {
            wakeLock.acquire(8L * 60L * 60L * 1000L);
        }
        if (wifiLock != null && !wifiLock.isHeld()) {
            try {
                wifiLock.acquire();
            } catch (Throwable ignored) {
                // Ignore if device restricts WifiLock
            }
        }
    }

    private void releaseLocks() {
        if (wakeLock != null && wakeLock.isHeld()) {
            wakeLock.release();
        }
        if (wifiLock != null && wifiLock.isHeld()) {
            try {
                wifiLock.release();
            } catch (Throwable ignored) {
                // Ignore
            }
        }
    }

    private void loadCoverArtAsync(final String url) {
        if (url == null || url.trim().isEmpty()) {
            return;
        }
        synchronized (artCache) {
            Bitmap cached = artCache.get(url);
            if (cached != null && !cached.isRecycled()) {
                currentCoverBitmap = cached;
                return;
            }
        }
        if (artExecutor.isShutdown()) {
            return;
        }
        artExecutor.execute(new Runnable() {
            @Override
            public void run() {
                final Bitmap bmp = fetchScaledCoverBitmap(url);
                if (bmp == null) {
                    return;
                }
                synchronized (artCache) {
                    artCache.put(url, bmp);
                }
                MAIN_HANDLER.post(new Runnable() {
                    @Override
                    public void run() {
                        if (url.equals(currentCoverUrl)) {
                            currentCoverBitmap = bmp;
                            updateMediaSessionState();
                            if (foregroundStarted && notificationManager != null) {
                                notificationManager.notify(NOTIFICATION_ID, buildMediaNotification());
                            }
                        }
                    }
                });
            }
        });
    }

    private Bitmap fetchScaledCoverBitmap(String urlStr) {
        HttpURLConnection conn = null;
        InputStream in = null;
        try {
            String resolved = urlStr.startsWith("/")
                ? ("https://sonacast-ten.vercel.app" + urlStr)
                : urlStr;
            if (!resolved.startsWith("https://") && !resolved.startsWith("http://")) {
                return null;
            }
            conn = (HttpURLConnection) new URL(resolved).openConnection();
            conn.setConnectTimeout(5000);
            conn.setReadTimeout(6000);
            conn.setInstanceFollowRedirects(true);
            conn.connect();
            int code = conn.getResponseCode();
            if (code < 200 || code >= 300) {
                return null;
            }
            in = conn.getInputStream();
            ByteArrayOutputStream baos = new ByteArrayOutputStream();
            byte[] buf = new byte[8192];
            int total = 0;
            int read;
            while ((read = in.read(buf)) != -1) {
                total += read;
                if (total > 2 * 1024 * 1024) {
                    return null;
                }
                baos.write(buf, 0, read);
            }
            byte[] data = baos.toByteArray();
            BitmapFactory.Options bounds = new BitmapFactory.Options();
            bounds.inJustDecodeBounds = true;
            BitmapFactory.decodeByteArray(data, 0, data.length, bounds);
            int maxDim = Math.max(bounds.outWidth, bounds.outHeight);
            int sample = 1;
            while (maxDim / sample > 256) {
                sample *= 2;
            }
            BitmapFactory.Options opts = new BitmapFactory.Options();
            opts.inSampleSize = Math.max(1, sample);
            opts.inPreferredConfig = Bitmap.Config.RGB_565;
            Bitmap decoded = BitmapFactory.decodeByteArray(data, 0, data.length, opts);
            if (decoded == null) {
                return null;
            }
            if (decoded.getWidth() > 256 || decoded.getHeight() > 256) {
                float scale = 256.0f / Math.max(decoded.getWidth(), decoded.getHeight());
                int w = Math.max(1, Math.round(decoded.getWidth() * scale));
                int h = Math.max(1, Math.round(decoded.getHeight() * scale));
                Bitmap scaled = Bitmap.createScaledBitmap(decoded, w, h, true);
                if (scaled != decoded) {
                    decoded.recycle();
                }
                return scaled;
            }
            return decoded;
        } catch (Throwable ignored) {
            return null;
        } finally {
            if (in != null) {
                try {
                    in.close();
                } catch (Throwable ignored) {
                    // Ignore stream close failure
                }
            }
            if (conn != null) {
                try {
                    conn.disconnect();
                } catch (Throwable ignored) {
                    // Ignore disconnect failure
                }
            }
        }
    }

    private void updateMediaSessionState() {
        if (mediaSession == null) return;
        MediaMetadata.Builder metaBuilder = new MediaMetadata.Builder()
            .putString(MediaMetadata.METADATA_KEY_TITLE, currentTitle)
            .putString(MediaMetadata.METADATA_KEY_ARTIST, currentArtist);
        if (currentDurationMs > 0L) {
            metaBuilder.putLong(MediaMetadata.METADATA_KEY_DURATION, currentDurationMs);
        }
        if (currentCoverUrl != null && (currentCoverUrl.startsWith("https://") || currentCoverUrl.startsWith("http://"))) {
            metaBuilder.putString(MediaMetadata.METADATA_KEY_ALBUM_ART_URI, currentCoverUrl);
            metaBuilder.putString(MediaMetadata.METADATA_KEY_ART_URI, currentCoverUrl);
        }
        if (currentCoverBitmap != null && !currentCoverBitmap.isRecycled()) {
            metaBuilder.putBitmap(MediaMetadata.METADATA_KEY_ALBUM_ART, currentCoverBitmap);
            metaBuilder.putBitmap(MediaMetadata.METADATA_KEY_ART, currentCoverBitmap);
            metaBuilder.putBitmap(MediaMetadata.METADATA_KEY_DISPLAY_ICON, currentCoverBitmap);
        }
        mediaSession.setMetadata(metaBuilder.build());

        long actions = PlaybackState.ACTION_PLAY
            | PlaybackState.ACTION_PAUSE
            | PlaybackState.ACTION_PLAY_PAUSE
            | PlaybackState.ACTION_SKIP_TO_NEXT
            | PlaybackState.ACTION_SKIP_TO_PREVIOUS
            | PlaybackState.ACTION_STOP
            | PlaybackState.ACTION_SEEK_TO;
        int state = currentPlaying ? PlaybackState.STATE_PLAYING : PlaybackState.STATE_PAUSED;
        long effectivePos = currentPositionMs;
        if (currentPlaying && currentPositionMs >= 0L && currentPositionBaseElapsedMs > 0L) {
            long delta = Math.max(0L, SystemClock.elapsedRealtime() - currentPositionBaseElapsedMs);
            effectivePos = currentPositionMs + delta;
            if (currentDurationMs > 0L && effectivePos > currentDurationMs) {
                effectivePos = currentDurationMs;
            }
        }
        long pos = effectivePos >= 0L ? effectivePos : PlaybackState.PLAYBACK_POSITION_UNKNOWN;
        float speed = currentPlaying ? 1.0f : 0.0f;
        PlaybackState playbackState = new PlaybackState.Builder()
            .setActions(actions)
            .setState(state, pos, speed, SystemClock.elapsedRealtime())
            .build();
        mediaSession.setPlaybackState(playbackState);
    }

    private PendingIntent serviceActionIntent(String action, int requestCode) {
        Intent i = new Intent(this, PlaybackForegroundService.class);
        i.setAction(action);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE;
        return PendingIntent.getService(this, requestCode, i, flags);
    }

    private Notification buildMediaNotification() {
        Intent openIntent = new Intent(this, MainActivity.class);
        openIntent.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent contentIntent = PendingIntent.getActivity(
            this,
            0,
            openIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        Notification.Action prevAction = new Notification.Action.Builder(
            Icon.createWithResource(this, android.R.drawable.ic_media_previous),
            "Prev",
            serviceActionIntent(ACTION_PREV, 1)
        ).build();

        int toggleIcon = currentPlaying
            ? android.R.drawable.ic_media_pause
            : android.R.drawable.ic_media_play;
        String toggleLabel = currentPlaying ? "Pause" : "Play";
        Notification.Action toggleAction = new Notification.Action.Builder(
            Icon.createWithResource(this, toggleIcon),
            toggleLabel,
            serviceActionIntent(ACTION_TOGGLE, 2)
        ).build();

        Notification.Action nextAction = new Notification.Action.Builder(
            Icon.createWithResource(this, android.R.drawable.ic_media_next),
            "Next",
            serviceActionIntent(ACTION_NEXT, 3)
        ).build();

        String sub = currentLowCpu ? currentArtist + " | Eco 24/7" : currentArtist;

        Notification.Builder builder = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
            ? new Notification.Builder(this, CHANNEL_ID)
            : new Notification.Builder(this);

        if (currentCoverBitmap != null && !currentCoverBitmap.isRecycled()) {
            builder.setLargeIcon(currentCoverBitmap);
        }

        return builder
            .setContentTitle(currentTitle)
            .setContentText(sub)
            .setSmallIcon(R.drawable.ic_notif)
            .setContentIntent(contentIntent)
            .setOngoing(currentPlaying)
            .setOnlyAlertOnce(true)
            .setVisibility(Notification.VISIBILITY_PUBLIC)
            .addAction(prevAction)
            .addAction(toggleAction)
            .addAction(nextAction)
            .setStyle(
                new Notification.MediaStyle()
                    .setMediaSession(mediaSession.getSessionToken())
                    .setShowActionsInCompactView(0, 1, 2)
            )
            .build();
    }

    @Override
    public void onTaskRemoved(Intent rootIntent) {
        if (!currentPlaying) {
            stopSelf();
        }
        super.onTaskRemoved(rootIntent);
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    @Override
    public void onDestroy() {
        foregroundStarted = false;
        artExecutor.shutdownNow();
        stopSilentAudioFlingerKeepalive();
        abandonAudioFocus();
        releaseLocks();
        if (mediaSession != null) {
            mediaSession.setActive(false);
            mediaSession.release();
        }
        super.onDestroy();
    }
}
