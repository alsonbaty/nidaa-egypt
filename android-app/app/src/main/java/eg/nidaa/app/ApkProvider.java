package eg.nidaa.app;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;
import java.io.File;
import java.io.FileNotFoundException;

/** Hands out one file, read only: this app's own APK, so a donor can pass Nidaa on to someone beside them. */
public class ApkProvider extends ContentProvider {
    static final Uri URI = Uri.parse("content://eg.nidaa.app.apk/nidaa.apk");
    static final String TYPE = "application/vnd.android.package-archive";

    private File apk() {
        return new File(getContext().getApplicationInfo().sourceDir);
    }

    @Override
    public boolean onCreate() {
        return true;
    }

    @Override
    public String getType(Uri uri) {
        return TYPE;
    }

    @Override
    public ParcelFileDescriptor openFile(Uri uri, String mode) throws FileNotFoundException {
        if (!URI.equals(uri) || !"r".equals(mode)) throw new FileNotFoundException();
        return ParcelFileDescriptor.open(apk(), ParcelFileDescriptor.MODE_READ_ONLY);
    }

    @Override
    public Cursor query(Uri uri, String[] columns, String where, String[] args, String order) {
        String[] want = columns != null ? columns : new String[] {OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE};
        Object[] row = new Object[want.length];
        for (int i = 0; i < want.length; i++) {
            if (OpenableColumns.DISPLAY_NAME.equals(want[i])) row[i] = "nidaa.apk";
            else if (OpenableColumns.SIZE.equals(want[i])) row[i] = apk().length();
        }
        MatrixCursor c = new MatrixCursor(want, 1);
        c.addRow(row);
        return c;
    }

    @Override
    public Uri insert(Uri uri, ContentValues v) {
        throw new UnsupportedOperationException();
    }

    @Override
    public int delete(Uri uri, String where, String[] args) {
        throw new UnsupportedOperationException();
    }

    @Override
    public int update(Uri uri, ContentValues v, String where, String[] args) {
        throw new UnsupportedOperationException();
    }
}
