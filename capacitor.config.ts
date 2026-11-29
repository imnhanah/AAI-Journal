// Android shell for the AAICOREFX journal. The app is a thin native frame around the
// live site, so every deploy updates everyone with no new APK.
// Set AAI_APP_URL to the live address before running `npx cap sync android`.
const url = process.env.AAI_APP_URL || '';

import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.iaadigitalhub.aaicorefx',
  appName: 'AAICOREFX',
  webDir: 'dist',
  backgroundColor: '#0b1016',
  server: {
    ...(url ? { url, cleartext: false } : {}),
    androidScheme: 'https',
    // Shown from the app itself when the live site cannot be reached.
    errorPath: 'offline.html',
  },
  android: {
    allowMixedContent: false,
    backgroundColor: '#0b1016',
  },
  plugins: {
    SplashScreen: { launchShowDuration: 0, launchAutoHide: false, backgroundColor: '#0b1016', androidScaleType: 'CENTER_INSIDE' },
  },
};

export default config;
