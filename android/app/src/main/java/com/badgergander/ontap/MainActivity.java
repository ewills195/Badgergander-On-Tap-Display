package com.badgergander.ontap;

import android.content.Context;
import android.graphics.Bitmap;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.PowerManager;
import android.text.TextUtils;
import android.view.View;
import android.view.WindowManager;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebViewClient;

public class MainActivity extends BridgeActivity {

    private static final long OFFLINE_RETRY_DELAY_MS = 10_000L;
    private static final String WAKE_LOCK_TAG = "BadgerganderOnTap:KeepAwake";
    private final Handler retryHandler = new Handler(Looper.getMainLooper());
    private Runnable pendingRetry;
    private boolean mainFrameFailed = false;
    private PowerManager.WakeLock screenWakeLock;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        keepDisplayAwake();
        enterImmersiveMode();
        configureFreshWebViewCache();
        installOfflineRetryClient();
    }

    @Override
    public void onStart() {
        super.onStart();
        acquireScreenWakeLock();
    }

    @Override
    public void onResume() {
        super.onResume();
        keepDisplayAwake();
        acquireScreenWakeLock();
        enterImmersiveMode();
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) {
            keepDisplayAwake();
            enterImmersiveMode();
        }
    }

    @Override
    public void onStop() {
        releaseScreenWakeLock();
        super.onStop();
    }

    @Override
    public void onDestroy() {
        releaseScreenWakeLock();
        cancelPendingRetry();
        super.onDestroy();
    }

    private void keepDisplayAwake() {
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        View decorView = getWindow().getDecorView();
        if (decorView != null) {
            decorView.setKeepScreenOn(true);
        }
        if (this.bridge != null) {
            WebView webView = this.bridge.getWebView();
            if (webView != null) {
                webView.setKeepScreenOn(true);
            }
        }
    }

    @SuppressWarnings("deprecation")
    private void acquireScreenWakeLock() {
        if (screenWakeLock == null) {
            PowerManager powerManager = (PowerManager) getSystemService(Context.POWER_SERVICE);
            if (powerManager != null) {
                screenWakeLock = powerManager.newWakeLock(
                    PowerManager.SCREEN_BRIGHT_WAKE_LOCK | PowerManager.ON_AFTER_RELEASE,
                    WAKE_LOCK_TAG
                );
                screenWakeLock.setReferenceCounted(false);
            }
        }
        if (screenWakeLock != null && !screenWakeLock.isHeld()) {
            screenWakeLock.acquire();
        }
    }

    private void releaseScreenWakeLock() {
        if (screenWakeLock != null && screenWakeLock.isHeld()) {
            screenWakeLock.release();
        }
    }

    private void enterImmersiveMode() {
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        WindowInsetsControllerCompat controller =
            WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        if (controller != null) {
            controller.hide(WindowInsetsCompat.Type.systemBars());
            controller.setSystemBarsBehavior(
                WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
            );
        }
    }

    private void configureFreshWebViewCache() {
        if (this.bridge == null) {
            return;
        }
        WebView webView = this.bridge.getWebView();
        if (webView == null) {
            return;
        }
        // Clear HTTP disk/memory cache on launch (preserves localStorage credentials/settings)
        // so GitHub Pages updates appear immediately on Fire TV relaunch.
        webView.clearCache(true);
        WebSettings settings = webView.getSettings();
        if (settings != null) {
            settings.setCacheMode(WebSettings.LOAD_NO_CACHE);
        }
    }

    private void installOfflineRetryClient() {
        if (this.bridge == null) {
            return;
        }
        final String targetUrl = this.bridge.getServerUrl();
        if (targetUrl == null || targetUrl.isEmpty()) {
            return;
        }

        this.bridge.setWebViewClient(new BridgeWebViewClient(this.bridge) {
            @Override
            public void onPageStarted(WebView view, String url, Bitmap favicon) {
                if (url != null && url.startsWith(targetUrl)) {
                    mainFrameFailed = false;
                }
                super.onPageStarted(view, url, favicon);
            }

            @Override
            public void onReceivedError(
                WebView view,
                WebResourceRequest request,
                WebResourceError error
            ) {
                if (request != null && request.isForMainFrame()) {
                    mainFrameFailed = true;
                    showOfflineRetryScreen(view, targetUrl);
                    scheduleRetry(view, targetUrl);
                    return;
                }
                super.onReceivedError(view, request, error);
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                super.onPageFinished(view, url);
                if (!mainFrameFailed && url != null && url.startsWith(targetUrl)) {
                    cancelPendingRetry();
                }
            }
        });
    }

    private void scheduleRetry(final WebView view, final String targetUrl) {
        cancelPendingRetry();
        pendingRetry = () -> {
            if (!isFinishing() && !isDestroyed()) {
                view.loadUrl(targetUrl);
            }
        };
        retryHandler.postDelayed(pendingRetry, OFFLINE_RETRY_DELAY_MS);
    }

    private void cancelPendingRetry() {
        if (pendingRetry != null) {
            retryHandler.removeCallbacks(pendingRetry);
            pendingRetry = null;
        }
    }

    private void showOfflineRetryScreen(WebView view, String targetUrl) {
        String safeUrl = TextUtils.htmlEncode(targetUrl);
        String html =
            "<!doctype html><html><head><meta charset='utf-8'/>"
            + "<meta name='viewport' content='width=device-width,initial-scale=1'/>"
            + "<style>"
            + "body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;"
            + "background:#090d16;color:#f1f5f9;font-family:system-ui,-apple-system,sans-serif;text-align:center;padding:24px;}"
            + ".card{max-width:520px;background:#0f172a;border:1px solid rgba(255,255,255,0.14);"
            + "border-radius:16px;padding:32px;}"
            + "h1{margin:0 0 12px;font-size:24px;font-weight:800;}"
            + "p{margin:0 0 24px;color:#94a3b8;font-size:15px;line-height:1.5;}"
            + "a{display:inline-block;padding:12px 24px;border-radius:12px;background:#e11d48;"
            + "color:#fff;font-weight:700;text-decoration:none;font-size:15px;}"
            + "a:focus{outline:3px solid #fb7185;outline-offset:3px;}"
            + "</style></head><body>"
            + "<div class='card'>"
            + "<h1>Waiting for Network</h1>"
            + "<p>Unable to reach Badgergander On Tap. Retrying automatically every 10 seconds…</p>"
            + "<a id='retry' href='" + safeUrl + "'>Retry Now</a>"
            + "</div>"
            + "<script>var el=document.getElementById('retry');if(el)el.focus();</script>"
            + "</body></html>";

        view.loadDataWithBaseURL(null, html, "text/html", "utf-8", null);
    }
}
