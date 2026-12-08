# Releasing a new Android build (in-app update)

The app checks `https://aaijournal.trade/app-version.json` and offers the update when `versionCode` is higher than the installed build.

## Each release
1. In `android/app/build.gradle` raise `versionCode` by 1 (and set `versionName`).
2. Build the APK in Android Studio (Build > Build APK). It MUST be signed with the same key as the installed app, or Android will refuse the update.
3. Upload the APK to a public https address (no login, not behind Cloudflare Access).
4. Get its checksum: `shasum -a 256 app-release.apk` and its size in bytes.
5. Edit `public/app-version.json`:
   `versionCode`, `versionName`, `apkUrl` (https only), `sha256` (64 hex), `sizeBytes`, `notes` (short).
6. Deploy the site. Phones see the banner within hours, or at once via Profile > About > Check for update.

An empty `apkUrl`/`sha256` means "no update".

## Notes
- The first build containing this feature must be installed by hand once; after that updates happen in the app.
- `app-version.json` must be reachable without Cloudflare Access sign-in (add a bypass rule for that path).
- The APK is checked against `sha256` before Android's installer opens; a mismatch deletes the download.
