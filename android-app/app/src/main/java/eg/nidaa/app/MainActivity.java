package eg.nidaa.app;

import android.Manifest;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.database.Cursor;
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
import android.provider.ContactsContract;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

/** Shows the bundled Nidaa page. The page's CSP lets it reach only the map tiles and the live campaign list; everything else runs on the phone. */
public class MainActivity extends Activity {
    private static final String PAGE = "file:///android_asset/index.html";
    private static final int ASK_LOCATION = 1;
    private static final int PICK_FILE = 2, PICK_FRIEND = 3, ASK_CAMERA = 4;
    private static final long FRESH_MS = 30 * 60 * 1000L;
    private final Handler main = new Handler(Looper.getMainLooper());
    private WebView web;
    private LocationListener listener;
    private Boolean onFilm;
    private ValueCallback<Uri[]> picked;
    private PermissionRequest camera;
    private String inviteText;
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
                return !url.startsWith("file:///android_asset/");
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            /** The page asks for the camera only to read a campaign's QR code. */
            @Override
            public void onPermissionRequest(PermissionRequest r) {
                boolean videoOnly = r.getResources().length == 1 && PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(r.getResources()[0]);
                if (!videoOnly) {
                    r.deny();
                } else if (checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) {
                    r.grant(r.getResources());
                } else {
                    if (camera != null) camera.deny();
                    camera = r;
                    requestPermissions(new String[] {Manifest.permission.CAMERA}, ASK_CAMERA);
                }
            }

            @Override
            public void onPermissionRequestCanceled(PermissionRequest r) {
                if (camera == r) camera = null;
            }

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
        web.addJavascriptInterface(new ShareBridge(this), "NidaaShare");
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

        /** Opens the organiser app, where ambassadors apply. False when it is not installed. */
        @JavascriptInterface
        public boolean organizer() {
            Intent open = getPackageManager().getLaunchIntentForPackage("eg.nidaa.organizer");
            if (open == null) return false;
            startActivity(open);
            return true;
        }

        /** Hands the destination to the maps app the user has. The app sends only the campaign's place. */
        @JavascriptInterface
        public void nav(final double lat, final double lon, final boolean walk) {
            main.post(new Runnable() {
                @Override
                public void run() {
                    String at = lat + "," + lon;
                    try {
                        startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse("google.navigation:q=" + at + "&mode=" + (walk ? "w" : "d"))));
                    } catch (android.content.ActivityNotFoundException e) {
                        try {
                            startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse("geo:" + at + "?q=" + at)));
                        } catch (android.content.ActivityNotFoundException ignored) {
                        }
                    }
                }
            });
        }

        /** Moves the dot on the map while the app is on screen. Never asks for permission itself: locate() does. */
        @JavascriptInterface
        public void follow(final boolean on) {
            main.post(new Runnable() {
                @Override
                public void run() {
                    wantFollow = on;
                    if (on) startFollow(); else stopFollow();
                }
            });
        }

        /** Reads the simulated emergency call with the phone's own Arabic voice. No phone call is made. */
        @JavascriptInterface
        public void say(final String text) {
            web.post(new Runnable() {
                @Override
                public void run() {
                    speak(text);
                }
            });
        }

        @JavascriptInterface
        public void hush() {
            web.post(new Runnable() {
                @Override
                public void run() {
                    saying = null;
                    if (tts != null) tts.stop();
                }
            });
        }

        /** Android's own screen for downloading a voice. */
        @JavascriptInterface
        public void voice() {
            web.post(new Runnable() {
                @Override
                public void run() {
                    for (String a : new String[] {TextToSpeech.Engine.ACTION_INSTALL_TTS_DATA, "com.android.settings.TTS_SETTINGS"}) {
                        try {
                            startActivity(new Intent(a));
                            return;
                        } catch (ActivityNotFoundException | SecurityException e) {
                            // try the next one
                        }
                    }
                }
            });
        }

        /** Android's own contact picker: the app gets the one number the user taps, with no contacts permission. */
        @JavascriptInterface
        public void invite(final String text) {
            main.post(new Runnable() {
                @Override
                public void run() {
                    inviteText = text;
                    try {
                        startActivityForResult(new Intent(Intent.ACTION_PICK, ContactsContract.CommonDataKinds.Phone.CONTENT_URI), PICK_FRIEND);
                    } catch (ActivityNotFoundException e) {
                        share(text, false);
                    }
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
        if (code == PICK_FRIEND && result == RESULT_OK && data != null && data.getData() != null) message(data.getData());
        if (code != PICK_FILE || picked == null) return;
        picked.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(result, data));
        picked = null;
    }

    /** Opens WhatsApp, or SMS without it, on the one chosen number with the message written. The user presses send. */
    private void message(Uri friend) {
        String number = null;
        try (Cursor c = getContentResolver().query(friend, new String[] {ContactsContract.CommonDataKinds.Phone.NUMBER}, null, null, null)) {
            if (c != null && c.moveToFirst()) number = c.getString(0);
        }
        if (number == null) return;
        String n = number.replaceAll("[^0-9+]", "");
        String full = n.startsWith("+") ? n.substring(1) : n.startsWith("00") ? n.substring(2) : n.startsWith("0") ? "20" + n.substring(1) : n;
        Uri chat = Uri.parse("https://wa.me/" + full + "?text=" + Uri.encode(inviteText));
        for (String app : new String[] {"com.whatsapp", "com.whatsapp.w4b"}) {
            try {
                startActivity(new Intent(Intent.ACTION_VIEW, chat).setPackage(app));
                return;
            } catch (ActivityNotFoundException e) {
                // try the next one
            }
        }
        try {
            startActivity(new Intent(Intent.ACTION_SENDTO, Uri.parse("smsto:" + n)).putExtra("sms_body", inviteText));
        } catch (ActivityNotFoundException e) {
            // no messaging app on this device
        }
    }

    private boolean granted() {
        return checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED;
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] names, int[] results) {
        if (code == ASK_CAMERA && camera != null) {
            if (results.length > 0 && results[0] == PackageManager.PERMISSION_GRANTED) camera.grant(camera.getResources());
            else camera.deny();
            camera = null;
        }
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

    private TextToSpeech tts;
    private boolean ttsReady;
    private String saying;

    private void speak(String text) {
        saying = text;
        if (tts == null) {
            tts = new TextToSpeech(this, new TextToSpeech.OnInitListener() {
                @Override
                public void onInit(int status) {
                    ttsReady = status == TextToSpeech.SUCCESS;
                    if (ttsReady) {
                        tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                            @Override
                            public void onStart(String id) {
                            }

                            @Override
                            public void onDone(String id) {
                                said(id, true);
                            }

                            @Override
                            public void onError(String id) {
                                said(id, false);
                            }
                        });
                    }
                    sayNow();
                }
            });
        } else {
            sayNow();
        }
    }

    private void sayNow() {
        String text = saying;
        if (text == null || tts == null) return;
        String id = String.valueOf(text.hashCode());
        java.util.Locale ar = new java.util.Locale("ar", "EG");
        if (!ttsReady) {
            said(id, false);
            tts.shutdown(); // so that the next call tries again
            tts = null;
            return;
        }
        if (tts.setLanguage(ar) < TextToSpeech.LANG_AVAILABLE && tts.setLanguage(new java.util.Locale("ar")) < TextToSpeech.LANG_AVAILABLE) {
            said(id, false);
            return;
        }
        if (tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, id) != TextToSpeech.SUCCESS) said(id, false);
    }

    /** Tells the page that the current sentence ended, or that there is no Arabic voice. */
    private void said(final String id, final boolean ok) {
        web.post(new Runnable() {
            @Override
            public void run() {
                if (saying == null || !id.equals(String.valueOf(saying.hashCode()))) return;
                saying = null;
                web.evaluateJavascript("self.nidaaSaid&&nidaaSaid(" + ok + ")", null);
            }
        });
    }

    private boolean wantFollow;
    private LocationListener follower;

    private void startFollow() {
        if (follower != null || !wantFollow || !granted()) return;
        LocationManager lm = (LocationManager) getSystemService(Context.LOCATION_SERVICE);
        follower = new LocationListener() {
            private long gpsAt;

            @Override
            public void onLocationChanged(Location l) {
                boolean gps = LocationManager.GPS_PROVIDER.equals(l.getProvider());
                if (gps) gpsAt = System.currentTimeMillis();
                else if (System.currentTimeMillis() - gpsAt < 10000) return; // GPS is better while it answers
                web.evaluateJavascript("self.nidaaMove&&nidaaMove(" + l.getLatitude() + "," + l.getLongitude() + ","
                        + (l.hasBearing() && l.getSpeed() > 1 ? String.valueOf(l.getBearing()) : "null") + ")", null);
            }

            @Override
            public void onStatusChanged(String p, int s, Bundle b) {
            }

            @Override
            public void onProviderEnabled(String p) {
            }

            @Override
            public void onProviderDisabled(String p) {
            }
        };
        for (String p : new String[] {LocationManager.GPS_PROVIDER, LocationManager.NETWORK_PROVIDER}) {
            try {
                if (lm.getAllProviders().contains(p)) lm.requestLocationUpdates(p, 2000, 4, follower, Looper.getMainLooper());
            } catch (SecurityException ignored) {
            }
        }
    }

    private void stopFollow() {
        if (follower == null) return;
        ((LocationManager) getSystemService(Context.LOCATION_SERVICE)).removeUpdates(follower);
        follower = null;
    }

    private void sendLocation(Location l) {
        if (l != null) startFollow();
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
        stopFollow();
        saying = null;
        if (tts != null) tts.stop();
        web.onPause(); // also stops the film's sound
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
        startFollow();
    }

    @Override
    protected void onDestroy() {
        main.removeCallbacksAndMessages(null);
        if (listener != null) ((LocationManager) getSystemService(Context.LOCATION_SERVICE)).removeUpdates(listener);
        if (tts != null) tts.shutdown();
        web.destroy();
        super.onDestroy();
    }
}
