package com.iaadigitalhub.aaicorefx;

import android.content.res.Configuration;
import android.graphics.Color;
import android.view.View;
import android.view.Window;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Paints the area behind the Android status bar and gesture bar in the page's own colour and
 * picks light or dark icons for them, so the app looks like one continuous screen in every theme.
 * The page draws under the bars where the phone allows it; this covers the phones where it cannot.
 */
@CapacitorPlugin(name = "AaiWindow")
public class AaiWindowPlugin extends Plugin {

    private int color = Color.parseColor("#0B1016");
    private boolean darkIcons = false;

    @PluginMethod
    public void setBars(final PluginCall call) {
        String value = call.getString("color", "#0B1016");
        try {
            color = Color.parseColor(value);
        } catch (IllegalArgumentException e) {
            call.reject("Bad colour");
            return;
        }
        darkIcons = Boolean.TRUE.equals(call.getBoolean("darkIcons", false));
        getBridge().executeOnMainThread(() -> {
            apply();
            call.resolve(new JSObject());
        });
    }

    @Override
    protected void handleOnConfigurationChanged(Configuration newConfig) {
        super.handleOnConfigurationChanged(newConfig);
        // Capacitor resets the window colour on a rotation or dark-mode change; put ours back afterwards.
        getBridge().getWebView().post(this::apply);
    }

    private void apply() {
        Window window = getActivity().getWindow();
        View decor = window.getDecorView();
        decor.setBackgroundColor(color);
        window.setStatusBarColor(Color.TRANSPARENT);
        window.setNavigationBarColor(Color.TRANSPARENT);
        WindowInsetsControllerCompat controller = WindowCompat.getInsetsController(window, decor);
        controller.setAppearanceLightStatusBars(darkIcons);
        controller.setAppearanceLightNavigationBars(darkIcons);
    }
}
