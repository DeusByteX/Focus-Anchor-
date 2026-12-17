package com.focusanchor.focus_anchor

import android.accessibilityservice.AccessibilityService
import android.content.Intent
import android.os.Handler
import android.os.Looper
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo

/**
 * Local-only AccessibilityService that enforces app blocking, short-form video
 * feed blocking (Shorts/Reels/Spotlight), website blocking, and daily limits.
 */
class FocusAccessibilityService : AccessibilityService() {

    private val handler = Handler(Looper.getMainLooper())
    private var lastBlockTimestamp = 0L

    private val paymentAndSystemSafeList = setOf(
        "com.android.systemui",
        "com.google.android.apps.nbu.paisa.user", // Google Pay
        "com.phonepe.app", // PhonePe
        "net.one97.paytm", // Paytm
        "in.org.npci.upiapp", // BHIM
        "com.amazon.mShop.android.shopping", // Amazon Pay
        "com.dreamplug.androidapp", // CRED
        "com.sbi.lotusintouch", // YONO SBI
        "com.snapwork.hdfc", // HDFC
        "com.csam.icici.bank.imobile", // iMobile
        "com.axis.mobile" // Axis Mobile
    )

    private val browserPackages = setOf(
        "com.android.chrome",
        "org.mozilla.firefox",
        "com.brave.browser",
        "com.microsoft.emmx",
        "com.sec.android.app.sbrowser",
        "com.opera.browser"
    )

    override fun onAccessibilityEvent(event: AccessibilityEvent?) {
        val pkg = event?.packageName?.toString() ?: return
        if (pkg == packageName || paymentAndSystemSafeList.contains(pkg)) return

        val now = System.currentTimeMillis()
        if (now - lastBlockTimestamp < 900L) return

        val session = FocusPrefs.getActiveSession(this)
        val sessionActive = session != null &&
            session.optBoolean("isRunning", false) &&
            !session.optBoolean("isPaused", false)
        val strictMode = sessionActive && session.optBoolean("strictMode", false)

        // 1. Strict mode tamper protection on Settings -> FocusAnchor
        if (strictMode && pkg == "com.android.settings") {
            val root = rootInActiveWindow
            if (root != null && containsText(root, "FocusAnchor")) {
                triggerBlock("Strict Mode Protection", "Settings (FocusAnchor)")
                return
            }
        }

        // 2. Active session or active recurring schedule app block
        val scheduleBlocked = FocusPrefs.getActiveScheduleBlockedApps(this)
        val blockedApps = FocusPrefs.getBlockedApps(this)

        if ((sessionActive && blockedApps.contains(pkg)) || scheduleBlocked.contains(pkg)) {
            val reason = if (sessionActive) "Active Focus Session" else "Scheduled Focus Window"
            triggerBlock(reason, resolveAppLabel(pkg))
            return
        }

        // 3. Daily per-app or global usage limits (second-level accuracy)
        val dailyLimits = FocusPrefs.getDailyLimits(this)
        val globalLimit = FocusPrefs.getGlobalLimitMinutes(this)
        if (dailyLimits.containsKey(pkg) || globalLimit > 0) {
            val usageSec = UsageStatsHelper.getTodayUsageSeconds(this)
            val appLimitMin = dailyLimits[pkg]
            val appUsedSec = usageSec[pkg] ?: 0
            if (appLimitMin != null && appUsedSec >= appLimitMin * 60) {
                triggerBlock("Daily Limit Reached ($appLimitMin min)", resolveAppLabel(pkg))
                return
            }
            if (globalLimit > 0 && blockedApps.contains(pkg)) {
                val totalUsedSec = usageSec.values.sum()
                if (totalUsedSec >= globalLimit * 60) {
                    triggerBlock("Global Screen Limit ($globalLimit min)", resolveAppLabel(pkg))
                    return
                }
            }
        }

        // 4. Short-form content blocking (YouTube Shorts, Instagram Reels, FB Reels, Snapchat)
        val shortForm = FocusPrefs.getShortFormConfig(this)
        val root = rootInActiveWindow
        if (root != null) {
            if (pkg == "com.google.android.youtube" && shortForm.optBoolean("blockYouTubeShorts", true)) {
                if (hasAnyViewId(root, listOf(
                        "com.google.android.youtube:id/reel_watch_fragment",
                        "com.google.android.youtube:id/reel_player_page_container",
                        "com.google.android.youtube:id/shorts_shelf_container"
                    ))) {
                    triggerBlock("Short-Form Blocker", "YouTube Shorts")
                    return
                }
            }
            if (pkg == "com.instagram.android" && shortForm.optBoolean("blockInstagramReels", true)) {
                if (hasAnyViewId(root, listOf(
                        "com.instagram.android:id/clips_viewer_view_pager",
                        "com.instagram.android:id/reel_viewer_root"
                    ))) {
                    triggerBlock("Short-Form Blocker", "Instagram Reels")
                    return
                }
            }
            if (pkg == "com.facebook.katana" && shortForm.optBoolean("blockFacebookReels", true)) {
                if (containsText(root, "Reels")) {
                    triggerBlock("Short-Form Blocker", "Facebook Reels")
                    return
                }
            }
            if (pkg == "com.snapchat.android" && shortForm.optBoolean("blockSnapchatSpotlight", true)) {
                if (containsText(root, "Spotlight")) {
                    triggerBlock("Short-Form Blocker", "Snapchat Spotlight")
                    return
                }
            }

            // 5. Website blocking in browsers
            if (shortForm.optBoolean("blockWebsites", true) && browserPackages.contains(pkg)) {
                val blockedDomains = FocusPrefs.getBlockedWebsites(this)
                if (blockedDomains.isNotEmpty()) {
                    val urlText = extractBrowserUrl(root)?.lowercase()
                    if (urlText != null) {
                        val matched = blockedDomains.firstOrNull { domain ->
                            urlText.contains(domain)
                        }
                        if (matched != null) {
                            triggerBlock("Blocked Website", matched)
                            return
                        }
                    }
                }
            }
        }
    }

    override fun onInterrupt() {
        // Required override
    }

    private fun triggerBlock(reason: String, target: String) {
        lastBlockTimestamp = System.currentTimeMillis()
        FocusPrefs.incrementBlockedAttempts(this)
        performGlobalAction(GLOBAL_ACTION_HOME)
        val intent = Intent(this, BlockScreenActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or
                Intent.FLAG_ACTIVITY_CLEAR_TOP or
                Intent.FLAG_ACTIVITY_SINGLE_TOP
            putExtra(BlockScreenActivity.EXTRA_REASON, reason)
            putExtra(BlockScreenActivity.EXTRA_TARGET, target)
        }
        handler.postDelayed({
            runCatching { startActivity(intent) }
        }, 220L)
    }

    private fun resolveAppLabel(pkg: String): String {
        return runCatching {
            val info = packageManager.getApplicationInfo(pkg, 0)
            packageManager.getApplicationLabel(info).toString()
        }.getOrDefault(pkg)
    }

    private fun hasAnyViewId(root: AccessibilityNodeInfo, ids: List<String>): Boolean {
        for (id in ids) {
            val nodes = root.findAccessibilityNodeInfosByViewId(id)
            if (!nodes.isNullOrEmpty()) return true
        }
        return false
    }

    private fun containsText(root: AccessibilityNodeInfo, query: String): Boolean {
        val nodes = root.findAccessibilityNodeInfosByText(query)
        return !nodes.isNullOrEmpty()
    }

    private fun extractBrowserUrl(root: AccessibilityNodeInfo): String? {
        val urlIds = listOf(
            "com.android.chrome:id/url_bar",
            "com.brave.browser:id/url_bar",
            "com.microsoft.emmx:id/url_bar",
            "org.mozilla.firefox:id/mozac_browser_toolbar_url_view",
            "com.sec.android.app.sbrowser:id/location_bar_edit_text",
            "com.opera.browser:id/url_field"
        )
        for (id in urlIds) {
            val nodes = root.findAccessibilityNodeInfosByViewId(id)
            if (!nodes.isNullOrEmpty()) {
                val text = nodes[0].text?.toString()
                if (!text.isNullOrBlank()) return text
            }
        }
        return null
    }
}
