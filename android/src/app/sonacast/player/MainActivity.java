package app.sonacast.player;

import android.app.Activity;
import android.app.PictureInPictureParams;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.provider.Settings;
import android.util.Rational;
import android.view.View;
import android.webkit.CookieManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

public class MainActivity extends Activity implements PlaybackForegroundService.MediaActionListener {
    private static final String SONACAST_ORIGIN = "https://sonacast-ten.vercel.app/";
    private android.widget.FrameLayout rootContainer;
    private BackgroundAudioWebView webView;
    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private volatile boolean latestIsPlaying = false;
    private volatile boolean latestLowCpu = false;
    private volatile String latestTitle = "Sonacast";
    private volatile String latestArtist = "24/7 Audio Stream";
    private volatile String latestCoverUrl = "";
    private volatile long latestDurationMs = 0L;
    private volatile long latestPositionMs = -1L;
    private volatile long latestPositionUpdatedAtMs = 0L;
    private volatile boolean inBackground = false;
    private boolean serviceActivated = false;
    private boolean bgReinforced = false;

    private long estimateCurrentPositionMs() {
        long pos = latestPositionMs;
        if (latestIsPlaying && pos >= 0L && latestPositionUpdatedAtMs > 0L) {
            long elapsed = Math.max(0L, SystemClock.elapsedRealtime() - latestPositionUpdatedAtMs);
            pos = pos + elapsed;
        }
        if (latestDurationMs > 0L && pos > latestDurationMs) {
            pos = latestDurationMs;
        }
        return pos;
    }

    private final Runnable bgResumeKickRunnable = new Runnable() {
        @Override
        public void run() {
            if (!inBackground || !latestIsPlaying || webView == null) return;
            webView.onResume();
            webView.resumeTimers();
            webView.evaluateJavascript(
                "window.__sonacastAndroidBgKeepAlive && window.__sonacastAndroidBgKeepAlive();",
                null
            );
        }
    };

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setVolumeControlStream(android.media.AudioManager.STREAM_MUSIC);

        if (Build.VERSION.SDK_INT >= 33) {
            if (checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS)
                != PackageManager.PERMISSION_GRANTED) {
                requestPermissions(
                    new String[] { android.Manifest.permission.POST_NOTIFICATIONS },
                    101
                );
            }
        }

        webView = new BackgroundAudioWebView(this);
        webView.setKeepAliveInBackground(true);
        webView.setLayerType(View.LAYER_TYPE_HARDWARE, null);
        webView.setOverScrollMode(View.OVER_SCROLL_NEVER);

        // Critical on Android 8+: prevent OS from waiving/freezing the Chromium WebView renderer process in background
        if (Build.VERSION.SDK_INT >= 26) {
            webView.setRendererPriorityPolicy(WebView.RENDERER_PRIORITY_IMPORTANT, false);
        }

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setJavaScriptCanOpenWindowsAutomatically(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);

        // Remove '; wv' token so YouTube mobile embed does not trigger its WebView-specific background pause block
        String defaultUa = settings.getUserAgentString();
        if (defaultUa != null && defaultUa.contains("; wv")) {
            settings.setUserAgentString(defaultUa.replace("; wv", ""));
        }

        CookieManager cookieManager = CookieManager.getInstance();
        cookieManager.setAcceptCookie(true);
        cookieManager.setAcceptThirdPartyCookies(webView, true);

        webView.setWebChromeClient(new WebChromeClient());
        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                String host = uri.getHost();
                if (host != null && (
                    host.endsWith("vercel.app")
                    || host.contains("youtube.com")
                    || host.contains("youtu.be")
                    || host.contains("googlevideo.com")
                    || host.contains("itunes.apple.com")
                    || host.contains("deezer.com")
                )) {
                    return false;
                }
                Intent ext = new Intent(Intent.ACTION_VIEW, uri);
                startActivity(ext);
                return true;
            }
        });

        webView.addJavascriptInterface(new SonacastBridge(), "SonacastAndroid");
        PlaybackForegroundService.setMediaActionListener(this);

        rootContainer = new android.widget.FrameLayout(this);
        rootContainer.setBackgroundColor(android.graphics.Color.parseColor("#08090D"));
        rootContainer.addView(
            webView,
            new android.widget.FrameLayout.LayoutParams(
                android.view.ViewGroup.LayoutParams.MATCH_PARENT,
                android.view.ViewGroup.LayoutParams.MATCH_PARENT
            )
        );
        rootContainer.setOnApplyWindowInsetsListener(new android.view.View.OnApplyWindowInsetsListener() {
            @Override
            public android.view.WindowInsets onApplyWindowInsets(android.view.View v, android.view.WindowInsets insets) {
                if (Build.VERSION.SDK_INT >= 26 && isInPictureInPictureMode()) {
                    v.setPadding(0, 0, 0, 0);
                    if (Build.VERSION.SDK_INT >= 30) {
                        return android.view.WindowInsets.CONSUMED;
                    }
                    return insets.consumeSystemWindowInsets();
                }
                if (Build.VERSION.SDK_INT >= 30) {
                    android.graphics.Insets sys = insets.getInsets(
                        android.view.WindowInsets.Type.systemBars()
                        | android.view.WindowInsets.Type.displayCutout()
                        | android.view.WindowInsets.Type.ime()
                    );
                    v.setPadding(sys.left, sys.top, sys.right, sys.bottom);
                    return android.view.WindowInsets.CONSUMED;
                }
                v.setPadding(
                    insets.getSystemWindowInsetLeft(),
                    insets.getSystemWindowInsetTop(),
                    insets.getSystemWindowInsetRight(),
                    insets.getSystemWindowInsetBottom()
                );
                return insets.consumeSystemWindowInsets();
            }
        });
        setContentView(rootContainer);
        rootContainer.requestApplyInsets();
        webView.loadUrl(SONACAST_ORIGIN);
    }

    private void pushForegroundServiceState(
        String title,
        String artist,
        String coverUrl,
        boolean playing,
        boolean lowCpu,
        long durationMs,
        long positionMs
    ) {
        Intent svc = new Intent(MainActivity.this, PlaybackForegroundService.class);
        svc.setAction(PlaybackForegroundService.ACTION_UPDATE);
        svc.putExtra(PlaybackForegroundService.EXTRA_TITLE, title);
        svc.putExtra(PlaybackForegroundService.EXTRA_ARTIST, artist);
        svc.putExtra(PlaybackForegroundService.EXTRA_COVER_URL, coverUrl != null ? coverUrl : "");
        svc.putExtra(PlaybackForegroundService.EXTRA_PLAYING, playing);
        svc.putExtra(PlaybackForegroundService.EXTRA_LOW_CPU, lowCpu);
        svc.putExtra(PlaybackForegroundService.EXTRA_DURATION_MS, durationMs);
        svc.putExtra(PlaybackForegroundService.EXTRA_POSITION_MS, positionMs);
        if (Build.VERSION.SDK_INT >= 26) {
            startForegroundService(svc);
        } else {
            startService(svc);
        }
    }

    private void reinforceBackgroundPlayback() {
        inBackground = true;
        if (bgReinforced) return;
        bgReinforced = true;
        if (webView == null) return;
        webView.setKeepAliveInBackground(true);
        if (latestIsPlaying) {
            serviceActivated = true;
            pushForegroundServiceState(
                latestTitle,
                latestArtist,
                latestCoverUrl,
                true,
                latestLowCpu,
                latestDurationMs,
                estimateCurrentPositionMs()
            );
            webView.onResume();
            webView.resumeTimers();
            webView.evaluateJavascript(
                "window.__sonacastAndroidBackgroundState && window.__sonacastAndroidBackgroundState(true);",
                null
            );
            mainHandler.removeCallbacks(bgResumeKickRunnable);
            mainHandler.postDelayed(bgResumeKickRunnable, 700L);
        }
    }

    @Override
    protected void onPause() {
        super.onPause();
        CookieManager.getInstance().flush();
        reinforceBackgroundPlayback();
    }

    @Override
    protected void onStop() {
        super.onStop();
        CookieManager.getInstance().flush();
        reinforceBackgroundPlayback();
    }

    @Override
    public void onPictureInPictureModeChanged(
        boolean isInPictureInPictureMode,
        android.content.res.Configuration newConfig
    ) {
        super.onPictureInPictureModeChanged(isInPictureInPictureMode, newConfig);
        if (rootContainer != null) {
            rootContainer.requestApplyInsets();
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        inBackground = false;
        bgReinforced = false;
        mainHandler.removeCallbacks(bgResumeKickRunnable);
        if (rootContainer != null) {
            rootContainer.requestApplyInsets();
        }
        if (webView != null) {
            webView.onResume();
            webView.resumeTimers();
            webView.evaluateJavascript(
                "window.__sonacastAndroidBackgroundState && window.__sonacastAndroidBackgroundState(false);"
                + "window.__sonacastAndroidResumeSync && window.__sonacastAndroidResumeSync();",
                null
            );
        }
    }

    @Override
    public void onMediaAction(String action) {
        if (webView == null) return;
        String safeAction = action.replace("'", "");
        webView.evaluateJavascript(
            "window.__sonacastNativeMediaAction && window.__sonacastNativeMediaAction('" + safeAction + "');",
            null
        );
    }

    @Override
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
            return;
        }
        if (latestIsPlaying) {
            moveTaskToBack(true);
            return;
        }
        super.onBackPressed();
    }

    @Override
    public void onUserLeaveHint() {
        super.onUserLeaveHint();
        reinforceBackgroundPlayback();
    }

    @Override
    protected void onDestroy() {
        mainHandler.removeCallbacks(bgResumeKickRunnable);
        PlaybackForegroundService.setMediaActionListener(null);
        if (webView != null) {
            webView.setKeepAliveInBackground(false);
            webView.destroy();
        }
        super.onDestroy();
    }

    private class SonacastBridge {
        @JavascriptInterface
        public boolean isNativeApp() {
            return true;
        }

        @JavascriptInterface
        public boolean isInBackground() {
            return inBackground;
        }

        @JavascriptInterface
        public void syncPlaybackState(
            final String title,
            final String artist,
            final boolean isPlaying,
            final boolean lowCpuMode
        ) {
            syncPlaybackStateV3(
                title,
                artist,
                latestCoverUrl,
                isPlaying,
                lowCpuMode,
                latestDurationMs,
                estimateCurrentPositionMs()
            );
        }

        @JavascriptInterface
        public void syncPlaybackStateEx(
            final String title,
            final String artist,
            final boolean isPlaying,
            final boolean lowCpuMode,
            final long durationMs,
            final long positionMs
        ) {
            syncPlaybackStateV3(
                title,
                artist,
                latestCoverUrl,
                isPlaying,
                lowCpuMode,
                durationMs,
                positionMs
            );
        }

        @JavascriptInterface
        public void syncPlaybackStateV3(
            final String title,
            final String artist,
            final String coverUrl,
            final boolean isPlaying,
            final boolean lowCpuMode,
            final long durationMs,
            final long positionMs
        ) {
            latestTitle = (title != null && !title.isEmpty()) ? title : "Sonacast";
            latestArtist = (artist != null && !artist.isEmpty()) ? artist : "24/7 Audio Stream";
            latestCoverUrl = coverUrl != null ? coverUrl : "";
            latestIsPlaying = isPlaying;
            latestLowCpu = lowCpuMode;
            if (durationMs > 0L) {
                latestDurationMs = durationMs;
            }
            if (positionMs >= 0L) {
                latestPositionMs = positionMs;
                latestPositionUpdatedAtMs = SystemClock.elapsedRealtime();
            }
            if (!isPlaying && !serviceActivated) {
                return;
            }
            serviceActivated = true;
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    pushForegroundServiceState(
                        latestTitle,
                        latestArtist,
                        latestCoverUrl,
                        isPlaying,
                        lowCpuMode,
                        latestDurationMs,
                        latestPositionMs
                    );
                }
            });
        }

        @JavascriptInterface
        public void enterPip() {
            if (Build.VERSION.SDK_INT >= 26) {
                runOnUiThread(new Runnable() {
                    @Override
                    public void run() {
                        PictureInPictureParams params = new PictureInPictureParams.Builder()
                            .setAspectRatio(new Rational(16, 9))
                            .build();
                        enterPictureInPictureMode(params);
                    }
                });
            }
        }

        @JavascriptInterface
        public void requestBatteryUnrestricted() {
            if (Build.VERSION.SDK_INT >= 23) {
                runOnUiThread(new Runnable() {
                    @Override
                    public void run() {
                        Intent i = new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS);
                        i.setData(Uri.parse("package:" + getPackageName()));
                        startActivity(i);
                    }
                });
            }
        }
    }
}
