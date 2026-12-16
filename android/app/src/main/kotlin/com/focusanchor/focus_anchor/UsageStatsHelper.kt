package com.focusanchor.focus_anchor

import android.app.AppOpsManager
import android.app.usage.UsageEvents
import android.app.usage.UsageStatsManager
import android.content.Context
import android.os.Build
import android.os.Process
import java.util.Calendar

/**
 * Computes exact per-app foreground screen time for today using UsageEvents
 * (accurate down to the second, including currently active foreground apps).
 */
object UsageStatsHelper {

    private val ignoredPackages = setOf(
        "com.android.systemui",
        "com.google.android.apps.nexuslauncher",
        "com.android.launcher",
        "com.android.launcher3",
        "com.google.android.inputmethod.latin",
        "com.android.permissioncontroller"
    )

    @Suppress("DEPRECATION")
    fun hasUsageStatsPermission(context: Context): Boolean {
        val appOps = context.getSystemService(Context.APP_OPS_SERVICE) as AppOpsManager
        val mode = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            appOps.unsafeCheckOpNoThrow(
                AppOpsManager.OPSTR_GET_USAGE_STATS,
                Process.myUid(),
                context.packageName
            )
        } else {
            appOps.checkOpNoThrow(
                AppOpsManager.OPSTR_GET_USAGE_STATS,
                Process.myUid(),
                context.packageName
            )
        }
        return mode == AppOpsManager.MODE_ALLOWED
    }

    fun getTodayUsageSeconds(context: Context): Map<String, Int> {
        if (!hasUsageStatsPermission(context)) return emptyMap()
        val usm = context.getSystemService(Context.USAGE_STATS_SERVICE) as? UsageStatsManager
            ?: return emptyMap()

        val cal = Calendar.getInstance().apply {
            set(Calendar.HOUR_OF_DAY, 0)
            set(Calendar.MINUTE, 0)
            set(Calendar.SECOND, 0)
            set(Calendar.MILLISECOND, 0)
        }
        val start = cal.timeInMillis
        val end = System.currentTimeMillis()
        if (end <= start) return emptyMap()

        val events = usm.queryEvents(start, end) ?: return emptyMap()
        val event = UsageEvents.Event()

        // Track per-activity keys so overlapping in-app transitions don't prematurely close package time.
        val activeActivities = mutableMapOf<String, Long>()
        val totalMs = mutableMapOf<String, Long>()

        while (events.hasNextEvent()) {
            events.getNextEvent(event)
            val pkg = event.packageName ?: continue
            if (pkg == context.packageName || ignoredPackages.contains(pkg)) continue
            val actKey = "$pkg/${event.className ?: ""}"

            when (event.eventType) {
                UsageEvents.Event.ACTIVITY_RESUMED -> {
                    activeActivities[actKey] = event.timeStamp
                }
                UsageEvents.Event.ACTIVITY_PAUSED,
                UsageEvents.Event.ACTIVITY_STOPPED -> {
                    val started = activeActivities.remove(actKey)
                        ?: activeActivities.entries.firstOrNull { it.key.startsWith("$pkg/") }?.let {
                            activeActivities.remove(it.key)
                        }
                    if (started != null && event.timeStamp > started) {
                        totalMs[pkg] = (totalMs[pkg] ?: 0L) + (event.timeStamp - started)
                    }
                }
            }
        }

        // Include any app currently in the foreground up to `end`
        for ((actKey, started) in activeActivities) {
            val pkg = actKey.substringBefore('/')
            if (end > started) {
                totalMs[pkg] = (totalMs[pkg] ?: 0L) + (end - started)
            }
        }

        return totalMs.mapValues { (_, ms) -> (ms / 1000L).toInt() }
    }

    fun getTodayUsageMinutes(context: Context): Map<String, Int> {
        return getTodayUsageSeconds(context).mapValues { (_, sec) -> sec / 60 }
    }
}
