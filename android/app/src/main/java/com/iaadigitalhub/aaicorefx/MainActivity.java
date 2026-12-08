package com.iaadigitalhub.aaicorefx;

import android.os.Bundle;
import androidx.core.view.WindowCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(AaiWindowPlugin.class);
        registerPlugin(AaiUpdatePlugin.class);
        super.onCreate(savedInstanceState);
        // Let the page run under the status bar and gesture bar on every Android version.
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
    }
}
