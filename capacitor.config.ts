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
    // AAI_CLEARTEXT=1 is only for testing against a dev server on the local network.
    ...(url ? { url, cleartext: process.env.AAI_CLEARTEXT === '1' } : {}),
    androidScheme: 'https',
    // Keep Cloudflare Access sign-in pages inside the app instead of handing them to Chrome.
    allowNavigation: ['aaijournal.trade', '*.aaijournal.trade', '*.cloudflareaccess.com'],
    // Shown from the app itself when the live site cannot be reached.
    errorPath: 'offline.html',
  },
  android: {
    allowMixedContent: false,
    backgroundColor: '#0b1016',
  },
  plugins: {
    // The page draws under the status bar and gesture bar; the site's own safe-area spacing keeps content clear.
    SystemBars: { insetsHandling: 'css', initialViewportFitValueHint: 'cover' },
    StatusBar: { overlaysWebView: true },
    // Lock-screen alerts use the AAI monogram and the app's green.
    LocalNotifications: { smallIcon: 'ic_stat_aai', iconColor: '#3ecf8e' },
    SplashScreen: { launchShowDuration: 0, launchAutoHide: false, backgroundColor: '#0b1016', androidScaleType: 'CENTER_INSIDE' },
  },
};

export default config;
