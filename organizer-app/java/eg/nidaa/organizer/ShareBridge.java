package eg.nidaa.organizer;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.widget.Toast;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.util.HashMap;
import java.util.Map;

/**
 * Hands the finished post to another app. The user always presses the last button there.
 * Setup: web.addJavascriptInterface(new ShareBridge(this), "NidaaShare");
 */
public class ShareBridge {
    private static final Map<String, String> APPS = new HashMap<String, String>();
    static {
        APPS.put("whatsapp", "com.whatsapp");
        APPS.put("facebook", "com.facebook.katana");
        APPS.put("instagram", "com.instagram.android");
        APPS.put("x", "com.twitter.android");
        APPS.put("linkedin", "com.linkedin.android");
    }
    private final Activity activity;

    ShareBridge(Activity activity) {
        this.activity = activity;
    }

    @JavascriptInterface
    public void share(final String target, String base64Jpeg, final String caption) {
        final Uri uri;
        try {
            uri = save(Base64.decode(base64Jpeg, Base64.DEFAULT));
        } catch (IOException | IllegalArgumentException e) {
            return;
        }
        activity.runOnUiThread(new Runnable() {
            @Override
            public void run() {
                open(target, uri, caption);
            }
        });
    }

    /** A new name each time, because apps may cache the picture by its address. Older posts are removed. */
    private Uri save(byte[] jpeg) throws IOException {
        File dir = new File(activity.getCacheDir(), PostProvider.DIR);
        dir.mkdirs();
        long now = System.currentTimeMillis();
        File[] old = dir.listFiles();
        if (old != null) for (File f : old) if (now - f.lastModified() > 3600000L) f.delete();
        String name = "nidaa-" + now + ".jpg";
        try (FileOutputStream out = new FileOutputStream(new File(dir, name))) {
            out.write(jpeg);
        }
        return Uri.parse("content://" + PostProvider.AUTHORITY + "/" + name);
    }

    private void open(String target, Uri uri, String caption) {
        ClipboardManager clip = (ClipboardManager) activity.getSystemService(Context.CLIPBOARD_SERVICE);
        clip.setPrimaryClip(ClipData.newPlainText("نداء مصر", caption));
        Intent send = new Intent(Intent.ACTION_SEND)
                .setType("image/jpeg")
                .putExtra(Intent.EXTRA_STREAM, uri)
                .putExtra(Intent.EXTRA_TEXT, caption)
                .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        send.setClipData(ClipData.newRawUri(null, uri));
        String pkg = APPS.get(target);
        if (pkg != null) {
            try {
                activity.startActivity(new Intent(send).setPackage(pkg));
                Toast.makeText(activity, "الكلام اتنسخ، الصقه لو مش ظاهر", Toast.LENGTH_LONG).show();
                return;
            } catch (ActivityNotFoundException e) {
                // the app is not installed: show every app that can take a picture
            }
        }
        activity.startActivity(Intent.createChooser(send, "شارك البوست"));
    }
}
