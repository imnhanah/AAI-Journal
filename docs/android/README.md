# AAICOREFX Android app

A thin native frame (Capacitor) around the live site. Every deploy updates everyone; the APK only
changes when the native shell does (icon, plugins, permissions).

## One-time setup (on the Mac)
1. Install Android Studio (it brings the Android SDK and Java).
2. In the project folder run `npm install` (adds the Capacitor packages).

## Build a debug APK for testing
1. Set the live address, then sync:
   `AAI_APP_URL=https://YOUR-LIVE-ADDRESS npm run build && AAI_APP_URL=https://YOUR-LIVE-ADDRESS npx cap sync android`
2. Open Android Studio: `npx cap open android`, wait for Gradle, then Build > Build APK(s).
   Or from a terminal: `cd android && ./gradlew assembleDebug`.
3. The APK is at `android/app/build/outputs/apk/debug/app-debug.apk`. Send it to the phone and install it
   (allow "install unknown apps" for the app you open it from).

## What to check on the phone
- App opens on the live site with the logo splash, then the Dashboard.
- Android back button: closes a sheet first, then goes back a page, and only leaves the app from the Dashboard.
- Switch off data: the "You're offline" screen shows; "Try again" reloads when data is back.
- Taps on the bottom nav, bell, switches and sheets give a light vibration.
- Status bar colour matches the theme (change theme and look again).

## Not done yet
- Push notifications (needs a Firebase project and `google-services.json`, plus the backend).
- Signed release build (the signing key stays with you; never commit it).
