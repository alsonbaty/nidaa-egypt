package eg.nidaa.app;

import android.Manifest;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.HapticFeedbackConstants;
import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

/** Shows the bundled Nidaa page. The page's CSP lets it reach only the map tiles and the live campaign list; everything else runs on the phone. */
public class MainActivity extends Activity {
    private static final String PAGE = "file:///android_asset/index.html";
    private static final int ASK_LOCATION = 1;
    private static final int PICK_FILE = 2;
    private static final long FRESH_MS = 30 * 60 * 1000L;
    private final Handler main = new Handler(Looper.getMainLooper());
    private WebView web;
    private LocationListener listener;
    private Boolean onFilm;
    private ValueCallback<Uri[]> picked;
    private boolean wantFine, askedFine;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        web.setBackgroundColor(0xFF06223F);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true); // the page keeps its state in localStorage
        s.setMediaPlaybackRequiresUserGesture(false); // the opening film starts muted
        s.setTextZoom(100);
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, String url) {
                return !PAGE.equals(url);
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> done, FileChooserParams params) {
                if (picked != null) picked.onReceiveValue(null);
                picked = done;
                Intent pick = new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("image/*");
                try {
                    startActivityForResult(pick, PICK_FILE);
                } catch (ActivityNotFoundException e) {
                    picked = null;
                    return false;
                }
                return true;
            }
        });
        web.addJavascriptInterface(new Bridge(), "NidaaNative");
        setContentView(web);
        web.loadUrl(PAGE);
    }

    /** What the bundled page may ask of the phone. Only that page is ever loaded. */
    private class Bridge {
        @JavascriptInterface
        public void haptic() {
            main.post(new Runnable() {
                @Override
                public void run() {
                    web.performHapticFeedback(HapticFeedbackConstants.KEYBOARD_TAP);
                }
            });
        }

        /** Opens Android's share screen with the text, and with this app's own APK while there is no download page. */
        @JavascriptInterface
        public void share(final String text, final boolean apk) {
            main.post(new Runnable() {
                @Override
                public void run() {
                    Intent send = new Intent(Intent.ACTION_SEND).putExtra(Intent.EXTRA_TEXT, text);
                    if (apk) {
                        send.setType(ApkProvider.TYPE).putExtra(Intent.EXTRA_STREAM, ApkProvider.URI);
                        send.setClipData(ClipData.newRawUri("Nidaa", ApkProvider.URI));
                        send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    } else {
                        send.setType("text/plain");
                    }
                    startActivity(Intent.createChooser(send, null));
                }
            });
        }

        /** Dark system bars over the opening film, light ones inside the app. */
        @JavascriptInterface
        public void bars(final boolean film) {
            main.post(new Runnable() {
                @Override
                public void run() {
                    if (onFilm != null && onFilm == film) return;
                    onFilm = film;
                    boolean lightNav = Build.VERSION.SDK_INT >= 26;
                    getWindow().setStatusBarColor(film ? 0xFF06223F : 0xFFF2F2F7);
                    getWindow().setNavigationBarColor(film ? 0xFF0B57A4 : lightNav ? 0xFFF2F2F7 : 0xFF0A1220);
                    int light = View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | (lightNav ? 0x10 /* LIGHT_NAVIGATION_BAR */ : 0);
                    web.setSystemUiVisibility(film ? 0 : light);
                }
            });
        }

        /** Registration needs only an approximate place; the map's own button and an organiser ask for the exact one. */
        @JavascriptInterface
        public void locate(final boolean precise) {
            main.post(new Runnable() {
                @Override
                public void run() {
                    boolean fine = checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED;
                    if (precise ? fine || askedFine && granted() : granted()) {
                        findLocation(precise);
                        return;
                    }
                    wantFine = precise;
                    askedFine |= precise;
                    requestPermissions(precise
                            ? new String[] {Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION}
                            : new String[] {Manifest.permission.ACCESS_COARSE_LOCATION}, ASK_LOCATION);
                }
            });
        }
    }

    @Override
    protected void onActivityResult(int code, int result, Intent data) {
        if (code != PICK_FILE || picked == null) return;
        picked.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(result, data));
        picked = null;
    }

    private boolean granted() {
        return checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED;
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] names, int[] results) {
        if (code != ASK_LOCATION) return;
        if (granted()) findLocation(wantFine);
        else sendLocation(null);
    }

    /** A recent known one if there is one, else one update within 10 seconds. */
    private void findLocation(boolean precise) {
        if (listener != null) return; // already looking
        final LocationManager lm = (LocationManager) getSystemService(Context.LOCATION_SERVICE);
        Location last = null;
        for (String p : lm.getAllProviders()) {
            try {
                Location l = lm.getLastKnownLocation(p);
                if (l != null && (last == null || l.getTime() > last.getTime())) last = l;
            } catch (SecurityException ignored) { // this provider needs precise location
            }
        }
        if (last != null && System.currentTimeMillis() - last.getTime() < (precise ? FRESH_MS / 15 : FRESH_MS)) {
            sendLocation(last);
            return;
        }
        final Location old = last;
        listener = new LocationListener() {
            @Override
            public void onLocationChanged(Location l) {
                finishLocation(lm, l);
            }

            @Override
            public void onStatusChanged(String p, int st, Bundle b) {
            }

            @Override
            public void onProviderEnabled(String p) {
            }

            @Override
            public void onProviderDisabled(String p) {
            }
        };
        for (String p : lm.getProviders(true)) {
            try {
                lm.requestLocationUpdates(p, 0, 0, listener, Looper.getMainLooper());
            } catch (SecurityException ignored) {
            }
        }
        main.postDelayed(new Runnable() {
            @Override
            public void run() {
                finishLocation(lm, old);
            }
        }, 10000);
    }

    private void finishLocation(LocationManager lm, Location l) {
        if (listener == null) return;
        lm.removeUpdates(listener);
        listener = null;
        main.removeCallbacksAndMessages(null);
        sendLocation(l);
    }

    private void sendLocation(Location l) {
        web.evaluateJavascript(l == null ? "nidaaLoc(null)" : "nidaaLoc(" + l.getLatitude() + "," + l.getLongitude() + ")", null);
    }

    /** Back closes what is open in the page first; the page answers "false" when nothing is. */
    @Override
    public void onBackPressed() {
        web.evaluateJavascript("self.nidaaBack?nidaaBack():false", new ValueCallback<String>() {
            @Override
            public void onReceiveValue(String handled) {
                if (!"true".equals(handled)) finish();
            }
        });
    }

    @Override
    protected void onPause() {
        web.onPause(); // also stops the film's sound
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
    }

    @Override
    protected void onDestroy() {
        main.removeCallbacksAndMessages(null);
        if (listener != null) ((LocationManager) getSystemService(Context.LOCATION_SERVICE)).removeUpdates(listener);
        web.destroy();
        super.onDestroy();
    }
}
