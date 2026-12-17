# Privacy Policy — FocusAnchor

**Effective Date:** December 17, 2026

FocusAnchor is built with a **100% local-first, zero-telemetry** architecture.

## 1. Data Collection & Sharing
- **No personal data is collected, sold, or transmitted** to any external server.
- All focus timers, blocked app lists, blocked website domains, daily usage limits, schedules, and session history are stored **exclusively on your device** in private Android `SharedPreferences` (`MODE_PRIVATE`, with `android:allowBackup="false"`).
- FocusAnchor includes **no third-party analytics, crash-reporting, or advertising SDKs**.

## 2. Permissions & Why They Are Used
- **Accessibility Service (`BIND_ACCESSIBILITY_SERVICE`):** Used solely on-device to detect when a user-selected distracting app, short-form video feed (Shorts/Reels/Spotlight), or blocked browser domain is opened during an active focus session or schedule. Screen content is never logged, stored, or sent off-device. Banking and UPI payment apps are explicitly excluded.
- **Usage Access (`PACKAGE_USAGE_STATS`):** Used solely on-device to compute today's foreground screen time and enforce user-configured daily app/global limits.
- **Display Over Other Apps (`SYSTEM_ALERT_WINDOW`):** Used to display the FocusAnchor block screen when a blocked app or site is opened.
- **Notifications (`POST_NOTIFICATIONS` / `FOREGROUND_SERVICE_SPECIAL_USE`):** Used to display the active focus countdown notification.
- **Internet & Package Install (`INTERNET`, `REQUEST_INSTALL_PACKAGES`):** Used only when checking for and downloading user-initiated in-app updates over HTTPS, after verifying the APK package name and SHA-256 signing certificate match FocusAnchor.
