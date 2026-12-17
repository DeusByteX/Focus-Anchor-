# Security Policy — FocusAnchor

## Release Signing & Secrets
- Release signing keys (`*.jks`, `*.keystore`) and `android/key.properties` are excluded from version control via `.gitignore` and `android/.gitignore`.
- Never commit signing keystores, passwords, or API tokens to this repository.

## App Hardening
- `android:allowBackup="false"` prevents unencrypted ADB/cloud backup extraction of local preferences.
- Internal services and screens (`BlockScreenActivity`, `FocusTimerService`, `FileProvider`) are marked `android:exported="false"`.
- `QUERY_ALL_PACKAGES` is omitted in favor of scoped `<queries>` for `LAUNCHER` activities.
- In-app updates only accept `https://` URLs and verify both the package name and SHA-256 signing certificate against the installed app before launching Android's package installer.
