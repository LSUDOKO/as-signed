package app.assigned;

import android.Manifest;
import android.app.Activity;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.media.AudioAttributes;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.text.TextUtils;
import android.view.WindowInsets;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebBackForwardList;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicReference;

/** Shows the As Signed checker and lets it reach you by vibration and notification. */
public class MainActivity extends Activity {
    private static final int MEDIA = 1, NOTIFY = 2, VIDEO = 3, ALERT = 4;
    private static final int NIGHT = Color.rgb(5, 7, 13);
    private static final String CHANNEL = "missed", CHECK = BuildConfig.HOME + "/check";
    /** Three pulses, long enough to feel through a table. */
    private static final long[] PULSES = { 0, 400, 150, 400, 150, 800 };

    private WebView web;
    private boolean live, asking, notifyWanted, notifyAsked;
    private final ArrayDeque<PermissionRequest> waiting = new ArrayDeque<>();
    private ValueCallback<Uri[]> chooser;
    /** A video another app shared, until the page collects it. Read off the main thread. */
    private final AtomicReference<Uri> shared = new AtomicReference<>();

    private static boolean ours(Uri u) {
        Uri home = Uri.parse(BuildConfig.HOME);
        return home.getScheme().equals(u.getScheme()) && home.getAuthority().equals(u.getAuthority());
    }

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG);
        web = new WebView(this);
        web.setBackgroundColor(NIGHT);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        web.setRendererPriorityPolicy(WebView.RENDERER_PRIORITY_IMPORTANT, false);
        web.addJavascriptInterface(new Phone(), "Phone");
        web.setWebViewClient(new Pages());
        web.setWebChromeClient(new Requests());
        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(NIGHT);
        root.addView(web);
        root.setOnApplyWindowInsetsListener((v, insets) -> {
            if (Build.VERSION.SDK_INT >= 30) {
                android.graphics.Insets i = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(i.left, i.top, i.right, i.bottom);
                return WindowInsets.CONSUMED;
            }
            v.setPadding(insets.getSystemWindowInsetLeft(), insets.getSystemWindowInsetTop(), insets.getSystemWindowInsetRight(), insets.getSystemWindowInsetBottom());
            return insets.consumeSystemWindowInsets();
        });
        setContentView(root);
        // Android repeats the first intent when it rebuilds the app or opens it from Recents. That is not a new share.
        boolean repeated = state != null || (getIntent().getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0;
        if (repeated || !takeShare(getIntent())) web.loadUrl(CHECK);
    }

    /** A tap on the alert or the launcher icon also lands here, and must leave the page alone. */
    @Override protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        takeShare(intent);
    }

    private boolean takeShare(Intent intent) {
        if (!Intent.ACTION_SEND.equals(intent.getAction())) return false;
        Uri video = intent.getParcelableExtra(Intent.EXTRA_STREAM);
        // A file: address could point at this app's own private files.
        if (video == null || !"content".equals(video.getScheme())) return false;
        shared.set(video);
        web.loadUrl(CHECK + "?shared");
        return true;
    }

    private class Pages extends WebViewClient {
        @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            if (ours(r.getUrl())) return false;
            if (r.isForMainFrame() && "https".equals(r.getUrl().getScheme())) open(new Intent(Intent.ACTION_VIEW, r.getUrl()));
            return true;
        }

        /** Runs off the main thread. */
        @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            if (!ours(r.getUrl())) {
                // The bridge exists in every page and frame, so no other site's page may load, whatever way it was asked for.
                // The offline page also comes past here, as a data: address.
                String accept = r.getRequestHeaders().get("Accept"), scheme = r.getUrl().getScheme();
                boolean page = r.isForMainFrame() || (accept != null && accept.contains("text/html"));
                return page && scheme != null && scheme.startsWith("http") ? reply(403, "Forbidden", "text/plain", null) : null;
            }
            return "/__shared".equals(r.getUrl().getPath()) ? sharedVideo(r) : null;
        }

        @Override public void onPageStarted(WebView v, String url, android.graphics.Bitmap icon) { setLive(false); }

        @Override public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
            if (r.isForMainFrame()) v.loadDataWithBaseURL(null, OFFLINE.replace("RETRY", TextUtils.htmlEncode(r.getUrl().toString())), "text/html", "utf-8", null);
        }

        /** Android may stop the page's process to free memory. Start again instead of crashing. */
        @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
            recreate();
            return true;
        }
    }

    private WebResourceResponse sharedVideo(WebResourceRequest r) {
        Uri video = r.isForMainFrame() || !"GET".equals(r.getMethod()) ? null : shared.getAndSet(null);
        if (video != null) try {
            String type = getContentResolver().getType(video);
            // Only ever a video type: a sharing app must not be able to hand over a web page as if it were ours.
            if (type == null || !type.startsWith("video/")) type = "video/mp4";
            InputStream in = getContentResolver().openInputStream(video);
            if (in != null) return reply(200, "OK", type, in);
        } catch (IOException | RuntimeException e) {
            // Deleted, or no longer readable. The page is told that there is nothing.
        }
        return reply(404, "Not Found", "text/plain", null);
    }

    private static WebResourceResponse reply(int status, String reason, String type, InputStream body) {
        return new WebResourceResponse(type, null, status, reason, Map.of("Cache-Control", "no-store", "X-Content-Type-Options", "nosniff"),
            body != null ? body : new ByteArrayInputStream(new byte[0]));
    }

    private class Requests extends WebChromeClient {
        @Override public void onPermissionRequest(PermissionRequest r) {
            if (!ours(r.getOrigin()) || needed(r) == null) { r.deny(); return; }
            waiting.add(r);
            ask();
        }
        @Override public void onPermissionRequestCanceled(PermissionRequest r) { waiting.remove(r); }

        @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> chosen, FileChooserParams p) {
            if (chooser != null) chooser.onReceiveValue(null);
            chooser = chosen;
            List<String> types = new ArrayList<>();
            for (String t : p.getAcceptTypes()) if (t.contains("/")) types.add(t);
            if (types.isEmpty()) types.add("video/*");
            Intent pick = new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE)
                .setType(types.size() == 1 ? types.get(0) : "*/*").putExtra(Intent.EXTRA_MIME_TYPES, types.toArray(new String[0]));
            try { startActivityForResult(pick, VIDEO); }
            catch (ActivityNotFoundException e) { chooser = null; return false; }
            return true;
        }
    }

    @Override protected void onActivityResult(int code, int result, Intent data) {
        super.onActivityResult(code, result, data);
        if (code != VIDEO || chooser == null) return;
        Uri video = result == RESULT_OK && data != null ? data.getData() : null;
        chooser.onReceiveValue(video != null && "content".equals(video.getScheme()) ? new Uri[] { video } : null);
        chooser = null;
    }

    private boolean granted(String permission) { return checkSelfPermission(permission) == PackageManager.PERMISSION_GRANTED; }

    /** The Android permissions behind a page's request, or null if it wants more than camera and microphone. */
    private static List<String> needed(PermissionRequest r) {
        List<String> names = new ArrayList<>();
        for (String resource : r.getResources()) {
            if (PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(resource)) names.add(Manifest.permission.CAMERA);
            else if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(resource)) names.add(Manifest.permission.RECORD_AUDIO);
            else return null;
        }
        return names;
    }

    /** Android refuses a second question while one is on the screen, so they are asked in turn, camera and microphone first. */
    private void ask() {
        if (asking) return;
        while (!waiting.isEmpty()) {
            List<String> missing = needed(waiting.peek());
            missing.removeIf(this::granted);
            if (!missing.isEmpty()) {
                asking = true;
                requestPermissions(missing.toArray(new String[0]), MEDIA);
                return;
            }
            PermissionRequest r = waiting.remove();
            r.grant(r.getResources());
        }
        if (notifyWanted && !notifyAsked && Build.VERSION.SDK_INT >= 33 && !granted(Manifest.permission.POST_NOTIFICATIONS)) {
            asking = notifyAsked = true;
            requestPermissions(new String[] { Manifest.permission.POST_NOTIFICATIONS }, NOTIFY);
        }
    }

    @Override public void onRequestPermissionsResult(int code, String[] names, int[] results) {
        asking = false;
        PermissionRequest r = code == MEDIA ? waiting.peek() : null;
        if (r != null && !needed(r).stream().allMatch(this::granted)) waiting.remove().deny();
        ask();
    }

    private void setLive(boolean on) {
        live = notifyWanted = on;
        if (on) {
            getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            ask();
        } else {
            getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            notifications().cancel(ALERT);
        }
    }

    private NotificationManager notifications() { return getSystemService(NotificationManager.class); }

    private void open(Intent intent) {
        try { startActivity(intent); }
        catch (ActivityNotFoundException e) { /* No app for it, so there is nothing to open. */ }
    }

    @SuppressWarnings("deprecation") // The replacement needs Android 13.
    private void alert(String title, String text) {
        // Vibrates as an alarm does, so that silent mode does not stop it.
        getSystemService(Vibrator.class).vibrate(VibrationEffect.createWaveform(PULSES, -1),
            new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).build());
        NotificationChannel channel = new NotificationChannel(CHANNEL, "Said aloud, not seen signed", NotificationManager.IMPORTANCE_HIGH);
        channel.setSound(null, null);
        channel.enableVibration(true);
        channel.setVibrationPattern(PULSES);
        notifications().createNotificationChannel(channel);
        PendingIntent back = PendingIntent.getActivity(this, 0, new Intent(this, MainActivity.class), PendingIntent.FLAG_IMMUTABLE);
        notifications().notify(ALERT, new Notification.Builder(this, CHANNEL)
            .setSmallIcon(R.drawable.ic_alert)
            .setColor(Color.rgb(255, 197, 61))
            .setContentTitle(title)
            .setContentText(text)
            .setStyle(new Notification.BigTextStyle().bigText(text))
            .setCategory(Notification.CATEGORY_REMINDER)
            .setVisibility(Notification.VISIBILITY_PRIVATE)
            .setContentIntent(back)
            .setAutoCancel(true)
            .build());
    }

    /** What the page may ask of the phone. Called off the main thread. */
    private class Phone {
        private void run(Runnable action) {
            runOnUiThread(() -> {
                String url = isDestroyed() ? null : web.getUrl();
                if (url != null && ours(Uri.parse(url))) action.run();
            });
        }
        @JavascriptInterface public void live(boolean on) { run(() -> setLive(on)); }
        @JavascriptInterface public void alert(String title, String text) { run(() -> MainActivity.this.alert(title, text)); }
        @JavascriptInterface public void quiet() { run(() -> notifications().cancel(ALERT)); }
        @JavascriptInterface public void share(String text) {
            run(() -> open(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text), null)));
        }
    }

    @Override public void onBackPressed() {
        if (live) moveTaskToBack(true); // An accidental Back must not end a live session.
        else if (cameFromOurPage()) web.goBack();
        else super.onBackPressed();
    }

    /** The offline page is in the history too, and going back to or from it would only load it again. */
    private boolean cameFromOurPage() {
        WebBackForwardList pages = web.copyBackForwardList();
        int now = pages.getCurrentIndex();
        return now > 0 && ours(Uri.parse(pages.getItemAtIndex(now).getUrl())) && ours(Uri.parse(pages.getItemAtIndex(now - 1).getUrl()));
    }

    @Override protected void onDestroy() {
        notifications().cancel(ALERT);
        web.destroy();
        super.onDestroy();
    }

    private static final String OFFLINE = "<meta name=viewport content='width=device-width'><title>Offline</title><body style='margin:0;min-height:100vh;display:grid;place-content:center;gap:16px;padding:32px;box-sizing:border-box;background:#05070d;color:#fff;font:18px sans-serif'>"
        + "<h1 style='margin:0;font-size:32px'>As Signed needs the internet</h1><p style='margin:0'>Check your connection, then try again.</p>"
        + "<a href='RETRY' style='color:#ffc53d;padding:14px 0'>Try again</a>";
}
