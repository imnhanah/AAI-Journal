package com.iaadigitalhub.aaicorefx;

import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;
import java.util.regex.Pattern;

/**
 * In-app update: downloads the new APK, checks its SHA-256 against the value in the release file,
 * then hands it to Android's own installer. The member still taps "Install" on Android's screen.
 */
@CapacitorPlugin(name = "AaiUpdate")
public class AaiUpdatePlugin extends Plugin {
    private static final Pattern HEX64 = Pattern.compile("^[0-9a-fA-F]{64}$");
    private volatile boolean busy = false;

    private File apkFile() {
        File dir = new File(getContext().getCacheDir(), "updates");
        //noinspection ResultOfMethodCallIgnored
        dir.mkdirs();
        return new File(dir, "update.apk");
    }

    private boolean installAllowed() {
        return Build.VERSION.SDK_INT < 26 || getContext().getPackageManager().canRequestPackageInstalls();
    }

    @PluginMethod
    public void download(final PluginCall call) {
        final String url = call.getString("url");
        final String sha256 = call.getString("sha256");
        if (url == null || !url.startsWith("https://")) { call.reject("The update link must be https."); return; }
        if (sha256 == null || !HEX64.matcher(sha256).matches()) { call.reject("The update checksum is missing."); return; }
        if (busy) { call.reject("An update is already downloading."); return; }
        busy = true;
        new Thread(new Runnable() {
            @Override
            public void run() {
                File out = apkFile();
                try {
                    HttpURLConnection connection = (HttpURLConnection) new URL(url).openConnection();
                    connection.setConnectTimeout(15000);
                    connection.setReadTimeout(30000);
                    connection.setInstanceFollowRedirects(true);
                    if (connection.getResponseCode() != 200) throw new Exception("Download failed (" + connection.getResponseCode() + ").");
                    long total = connection.getContentLengthLong();
                    MessageDigest digest = MessageDigest.getInstance("SHA-256");
                    long received = 0, lastEmit = 0;
                    try (InputStream in = connection.getInputStream(); FileOutputStream fileOut = new FileOutputStream(out, false)) {
                        byte[] buffer = new byte[64 * 1024];
                        int read;
                        while ((read = in.read(buffer)) != -1) {
                            fileOut.write(buffer, 0, read);
                            digest.update(buffer, 0, read);
                            received += read;
                            long now = System.currentTimeMillis();
                            if (now - lastEmit > 250) {
                                lastEmit = now;
                                JSObject progress = new JSObject();
                                progress.put("received", received);
                                progress.put("total", total);
                                notifyListeners("progress", progress);
                            }
                        }
                    }
                    StringBuilder hex = new StringBuilder();
                    for (byte b : digest.digest()) hex.append(String.format("%02x", b));
                    if (!hex.toString().equalsIgnoreCase(sha256)) {
                        //noinspection ResultOfMethodCallIgnored
                        out.delete();
                        throw new Exception("The download did not match its checksum, so it was discarded.");
                    }
                    JSObject done = new JSObject();
                    done.put("bytes", received);
                    call.resolve(done);
                } catch (Exception error) {
                    //noinspection ResultOfMethodCallIgnored
                    out.delete();
                    call.reject(error.getMessage() == null ? "Download failed." : error.getMessage());
                } finally {
                    busy = false;
                }
            }
        }).start();
    }

    @PluginMethod
    public void install(PluginCall call) {
        File file = apkFile();
        if (!file.exists()) { call.reject("The update file is missing. Download it again."); return; }
        if (!installAllowed()) { call.reject("Allow installs for this app first.", "NEEDS_PERMISSION"); return; }
        Context context = getContext();
        Uri uri = FileProvider.getUriForFile(context, context.getPackageName() + ".fileprovider", file);
        Intent intent = new Intent(Intent.ACTION_VIEW);
        intent.setDataAndType(uri, "application/vnd.android.package-archive");
        intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
        context.startActivity(intent);
        call.resolve();
    }

    @PluginMethod
    public void openInstallSettings(PluginCall call) {
        if (Build.VERSION.SDK_INT >= 26) {
            Intent intent = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getContext().getPackageName()));
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
        }
        call.resolve();
    }
}
