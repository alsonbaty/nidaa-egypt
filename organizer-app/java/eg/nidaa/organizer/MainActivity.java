package eg.nidaa.organizer;

import android.Manifest;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.view.HapticFeedbackConstants;
import android.view.View;
import android.webkit.GeolocationPermissions;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.ByteArrayInputStream;
import java.io.IOException;

/**
 * Shows the bundled organiser page. The files in assets/ are served under an https address that never leaves the
 * phone, because the camera and location only work on a secure page.
 */
public class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net", ORIGIN = "https://" + HOST + "/";
    private static final int ASK_LOCATION = 1, ASK_CAMERA = 2, PICK_PHOTO = 3;
    private static final String[] LOCATION = {Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION};
    private WebView web;
    private GeolocationPermissions.Callback geo;
    private String geoOrigin;
    private PermissionRequest camera;
    private ValueCallback<Uri[]> photo;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true); // the page keeps its state in localStorage
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(true); // the picked photo arrives as a content: address
        s.setMediaPlaybackRequiresUserGesture(false); // the camera preview starts by itself
        s.setTextZoom(100);
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, String url) {
                return true; // one page only
            }

            @Override
            public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                return HOST.equals(r.getUrl().getHost()) ? asset(r.getUrl().getPath()) : null;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onGeolocationPermissionsShowPrompt(String origin, GeolocationPermissions.Callback cb) {
                if (!HOST.equals(Uri.parse(origin).getHost())) { cb.invoke(origin, false, false); return; }
                if (located()) { cb.invoke(origin, true, false); return; }
                geo = cb;
                geoOrigin = origin;
                requestPermissions(LOCATION, ASK_LOCATION);
            }

            @Override
            public void onPermissionRequest(PermissionRequest r) {
                boolean video = r.getResources().length == 1 && PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(r.getResources()[0]);
                if (!video || !HOST.equals(r.getOrigin().getHost())) { r.deny(); return; }
                if (has(Manifest.permission.CAMERA)) { r.grant(r.getResources()); return; }
                camera = r;
                requestPermissions(new String[] {Manifest.permission.CAMERA}, ASK_CAMERA);
            }

            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams params) {
                if (photo != null) photo.onReceiveValue(null);
                photo = cb;
                try {
                    startActivityForResult(new Intent(Intent.ACTION_GET_CONTENT).setType("image/*").addCategory(Intent.CATEGORY_OPENABLE), PICK_PHOTO);
                } catch (ActivityNotFoundException e) {
                    photo = null;
                    return false;
                }
                return true;
            }

            @Override
            public void onPermissionRequestCanceled(PermissionRequest r) {
                if (r == camera) camera = null;
            }
        });
        web.addJavascriptInterface(new Bridge(), "NidaaNative");
        web.addJavascriptInterface(new ShareBridge(this), "NidaaShare");
        setContentView(web);
        web.loadUrl(ORIGIN + "index.html");
    }

    private boolean has(String p) { return checkSelfPermission(p) == PackageManager.PERMISSION_GRANTED; }

    private boolean located() { return has(LOCATION[0]) || has(LOCATION[1]); }

    @Override
    public void onRequestPermissionsResult(int code, String[] names, int[] results) {
        if (code == ASK_LOCATION && geo != null) { geo.invoke(geoOrigin, located(), false); geo = null; }
        if (code == ASK_CAMERA && camera != null) {
            if (has(Manifest.permission.CAMERA)) camera.grant(camera.getResources()); else camera.deny();
            camera = null;
        }
    }

    @Override
    protected void onActivityResult(int code, int result, Intent data) {
        if (code != PICK_PHOTO || photo == null) return;
        photo.onReceiveValue(result == RESULT_OK && data != null && data.getData() != null ? new Uri[] {data.getData()} : null);
        photo = null;
    }

    private WebResourceResponse asset(String path) {
        String type = path.endsWith(".html") ? "text/html" : path.endsWith(".js") ? "text/javascript"
                : path.endsWith(".css") ? "text/css" : path.endsWith(".json") ? "application/json"
                : path.endsWith(".jpg") ? "image/jpeg" : "text/plain";
        try {
            return new WebResourceResponse(type, "utf-8", getAssets().open(path.substring(1)));
        } catch (IOException e) {
            WebResourceResponse r = new WebResourceResponse("text/plain", "utf-8", new ByteArrayInputStream(new byte[0]));
            r.setStatusCodeAndReasonPhrase(404, "Not Found");
            return r;
        }
    }

    /** Back closes what is open in the page first; the page answers "false" when nothing is. */
    @Override
    public void onBackPressed() {
        web.evaluateJavascript("self.nidaaBack?nidaaBack():false", new ValueCallback<String>() {
            @Override
            public void onReceiveValue(String handled) {
                if (!"true".equals(handled)) moveTaskToBack(true);
            }
        });
    }

    @Override
    protected void onDestroy() {
        web.destroy();
        super.onDestroy();
    }

    private class Bridge {
        @JavascriptInterface
        public void haptic() {
            runOnUiThread(new Runnable() { @Override public void run() { web.performHapticFeedback(HapticFeedbackConstants.VIRTUAL_KEY); } });
        }

        @JavascriptInterface
        public void shareText(final String text) {
            runOnUiThread(new Runnable() { @Override public void run() { startActivity(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text), null)); } });
        }

        @JavascriptInterface
        public void awake(final boolean on) {
            runOnUiThread(new Runnable() { @Override public void run() { web.setKeepScreenOn(on); } });
        }

        /** Blue bars with white icons on the welcome screen, light bars with dark icons inside. */
        @JavascriptInterface
        public void bars(final boolean dark) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    getWindow().setStatusBarColor(dark ? 0xFF2A84DE : 0xFFF2F2F7);
                    getWindow().setNavigationBarColor(dark ? 0xFF06223F : Color.BLACK);
                    getWindow().getDecorView().setSystemUiVisibility(dark ? 0 : View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR);
                }
            });
        }
    }
}
