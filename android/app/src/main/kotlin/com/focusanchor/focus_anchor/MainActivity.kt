package com.focusanchor.focus_anchor

import android.Manifest
import android.accessibilityservice.AccessibilityServiceInfo
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.provider.Settings
import android.text.TextUtils
import android.view.accessibility.AccessibilityManager
import io.flutter.embedding.android.FlutterActivity
import io.flutter.embedding.engine.FlutterEngine
import io.flutter.plugin.common.EventChannel
import io.flutter.plugin.common.MethodChannel
import org.json.JSONArray
import org.json.JSONObject

class MainActivity : FlutterActivity() {

    private val methodChannelName = "com.focusanchor.focus_anchor/native"
    private val eventChannelName = "com.focusanchor.focus_anchor/timer_events"
    private val updateEventChannelName = "com.focusanchor.focus_anchor/update_events"
    private var eventSink: EventChannel.EventSink? = null
    private var updateEventSink: EventChannel.EventSink? = null

    override fun configureFlutterEngine(flutterEngine: FlutterEngine) {
        super.configureFlutterEngine(flutterEngine)

        EventChannel(flutterEngine.dartExecutor.binaryMessenger, eventChannelName)
            .setStreamHandler(object : EventChannel.StreamHandler {
                override fun onListen(arguments: Any?, events: EventChannel.EventSink?) {
                    eventSink = events
                    FocusTimerService.onTimerTick = { json ->
                        runOnUiThread {
                            eventSink?.success(json?.toString())
                        }
                    }
                    // Emit current state immediately
                    eventSink?.success(FocusPrefs.getActiveSession(this@MainActivity)?.toString())
                }

                override fun onCancel(arguments: Any?) {
                    eventSink = null
                    FocusTimerService.onTimerTick = null
                }
            })

        EventChannel(flutterEngine.dartExecutor.binaryMessenger, updateEventChannelName)
            .setStreamHandler(object : EventChannel.StreamHandler {
                override fun onListen(arguments: Any?, events: EventChannel.EventSink?) {
                    updateEventSink = events
                }

                override fun onCancel(arguments: Any?) {
                    updateEventSink = null
                }
            })

        MethodChannel(flutterEngine.dartExecutor.binaryMessenger, methodChannelName)
            .setMethodCallHandler { call, result ->
                when (call.method) {
                    "getPermissionStatus" -> {
                        result.success(getPermissionStatusMap())
                    }
                    "openAccessibilitySettings" -> {
                        startActivity(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS))
                        result.success(true)
                    }
                    "openUsageAccessSettings" -> {
                        startActivity(Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS))
                        result.success(true)
                    }
                    "openOverlaySettings" -> {
                        val intent = Intent(
                            Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                            Uri.parse("package:$packageName")
                        )
                        startActivity(intent)
                        result.success(true)
                    }
                    "openAppInfoSettings" -> {
                        val intent = Intent(
                            Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
                            Uri.parse("package:$packageName")
                        )
                        startActivity(intent)
                        result.success(true)
                    }
                    "requestNotificationPermission" -> {
                        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                            if (checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                                requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS), 2001)
                            }
                        }
                        result.success(true)
                    }
                    "getInstalledApps" -> {
                        result.success(queryLaunchableApps())
                    }
                    "getUsageStatsToday" -> {
                        val secMap = UsageStatsHelper.getTodayUsageSeconds(this)
                        val minMap = secMap.mapValues { (_, s) -> s / 60 }
                        result.success(mapOf(
                            "totalSeconds" to secMap.values.sum(),
                            "totalMinutes" to (secMap.values.sum() / 60),
                            "perAppSeconds" to secMap,
                            "perAppMinutes" to minMap
                        ))
                    }
                    "loadAllState" -> {
                        result.success(buildFullStateJson())
                    }
                    "syncConfig" -> {
                        val args = call.arguments as? Map<*, *> ?: emptyMap<String, Any>()
                        (args["blockedApps"] as? List<*>)?.mapNotNull { it?.toString() }?.toSet()?.let {
                            FocusPrefs.setBlockedApps(this, it)
                        }
                        (args["blockedWebsites"] as? List<*>)?.mapNotNull { it?.toString() }?.toSet()?.let {
                            FocusPrefs.setBlockedWebsites(this, it)
                        }
                        (args["shortFormConfig"] as? String)?.let { raw ->
                            runCatching { JSONObject(raw) }.getOrNull()?.let {
                                FocusPrefs.setShortFormConfig(this, it)
                            }
                        }
                        (args["dailyLimits"] as? Map<*, *>)?.let { rawMap ->
                            val parsed = mutableMapOf<String, Int>()
                            rawMap.forEach { (k, v) ->
                                val key = k?.toString()
                                val mins = (v as? Number)?.toInt()
                                if (key != null && mins != null && mins > 0) parsed[key] = mins
                            }
                            FocusPrefs.setDailyLimits(this, parsed)
                        }
                        (args["globalLimitMinutes"] as? Number)?.toInt()?.let {
                            FocusPrefs.setGlobalLimitMinutes(this, it)
                        }
                        (args["schedules"] as? String)?.let { raw ->
                            runCatching { JSONArray(raw) }.getOrNull()?.let {
                                FocusPrefs.setSchedules(this, it)
                            }
                        }
                        (args["themeId"] as? String)?.let {
                            FocusPrefs.setThemeId(this, it)
                        }
                        result.success(true)
                    }
                    "startTimer" -> {
                        val args = call.arguments as? Map<*, *> ?: emptyMap<String, Any>()
                        val durationSec = (args["durationSec"] as? Number)?.toInt() ?: 1500
                        val mode = args["mode"]?.toString() ?: "countdown"
                        val strictMode = args["strictMode"] as? Boolean ?: false
                        val label = args["label"]?.toString() ?: "Focus Session"

                        val intent = Intent(this, FocusTimerService::class.java).apply {
                            action = FocusTimerService.ACTION_START
                            putExtra(FocusTimerService.EXTRA_DURATION_SEC, durationSec)
                            putExtra(FocusTimerService.EXTRA_MODE, mode)
                            putExtra(FocusTimerService.EXTRA_STRICT_MODE, strictMode)
                            putExtra(FocusTimerService.EXTRA_LABEL, label)
                        }
                        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                            startForegroundService(intent)
                        } else {
                            startService(intent)
                        }
                        result.success(true)
                    }
                    "pauseTimer" -> {
                        startService(Intent(this, FocusTimerService::class.java).apply {
                            action = FocusTimerService.ACTION_PAUSE
                        })
                        result.success(true)
                    }
                    "resumeTimer" -> {
                        startService(Intent(this, FocusTimerService::class.java).apply {
                            action = FocusTimerService.ACTION_RESUME
                        })
                        result.success(true)
                    }
                    "stopTimer" -> {
                        startService(Intent(this, FocusTimerService::class.java).apply {
                            action = FocusTimerService.ACTION_STOP
                        })
                        result.success(true)
                    }
                    "getAppVersion" -> {
                        val (code, name) = AppUpdater.getInstalledVersion(this)
                        result.success(mapOf(
                            "versionCode" to code,
                            "versionName" to name,
                            "updateFeedUrl" to FocusPrefs.getUpdateFeedUrl(this),
                            "canInstallPackages" to AppUpdater.canRequestPackageInstalls(this)
                        ))
                    }
                    "setUpdateFeedUrl" -> {
                        val url = call.argument<String>("url") ?: ""
                        FocusPrefs.setUpdateFeedUrl(this, url)
                        result.success(true)
                    }
                    "checkForUpdate" -> {
                        val url = call.argument<String>("url")?.takeIf { it.isNotBlank() }
                            ?: FocusPrefs.getUpdateFeedUrl(this)
                        if (url.isBlank()) {
                            result.success(mapOf("hasUpdate" to false, "needsFeedUrl" to true))
                        } else {
                            AppUpdater.checkForUpdate(this, url) { res ->
                                result.success(res)
                            }
                        }
                    }
                    "openInstallUnknownAppsSettings" -> {
                        AppUpdater.openInstallUnknownAppsSettings(this)
                        result.success(true)
                    }
                    "downloadAndInstallUpdate" -> {
                        val apkUrl = call.argument<String>("apkUrl") ?: ""
                        if (!AppUpdater.canRequestPackageInstalls(this)) {
                            AppUpdater.openInstallUnknownAppsSettings(this)
                            result.success(false)
                        } else {
                            AppUpdater.downloadAndInstall(this, apkUrl) { event ->
                                updateEventSink?.success(JSONObject(event).toString())
                            }
                            result.success(true)
                        }
                    }
                    else -> result.notImplemented()
                }
            }
    }

    private fun getPermissionStatusMap(): Map<String, Any> {
        val accessibilityEnabled = isAccessibilityServiceEnabled()
        val usageStatsEnabled = UsageStatsHelper.hasUsageStatsPermission(this)
        val overlayEnabled = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            Settings.canDrawOverlays(this)
        } else true
        val notificationsEnabled = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED
        } else true

        return mapOf(
            "accessibility" to accessibilityEnabled,
            "usageStats" to usageStatsEnabled,
            "overlay" to overlayEnabled,
            "notifications" to notificationsEnabled,
            "androidSdkInt" to Build.VERSION.SDK_INT,
            "androidRelease" to (Build.VERSION.RELEASE ?: ""),
            "manufacturer" to (Build.MANUFACTURER ?: "")
        )
    }

    private fun isAccessibilityServiceEnabled(): Boolean {
        val am = getSystemService(Context.ACCESSIBILITY_SERVICE) as? AccessibilityManager
        val enabledServices = am?.getEnabledAccessibilityServiceList(
            AccessibilityServiceInfo.FEEDBACK_ALL_MASK
        )
        if (enabledServices != null) {
            val targetName = FocusAccessibilityService::class.java.name
            if (enabledServices.any {
                    val si = it.resolveInfo?.serviceInfo
                    si?.packageName == packageName && si.name == targetName
                }
            ) {
                return true
            }
        }

        val cn = ComponentName(this, FocusAccessibilityService::class.java)
        val full = cn.flattenToString()
        val short = cn.flattenToShortString()
        val enabled = Settings.Secure.getString(
            contentResolver,
            Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES
        ) ?: return false
        val splitter = TextUtils.SimpleStringSplitter(':')
        splitter.setString(enabled)
        while (splitter.hasNext()) {
            val item = splitter.next()
            if (item.equals(full, ignoreCase = true) || item.equals(short, ignoreCase = true)) {
                return true
            }
        }
        return false
    }

    private fun queryLaunchableApps(): List<Map<String, String>> {
        val intent = Intent(Intent.ACTION_MAIN, null).apply {
            addCategory(Intent.CATEGORY_LAUNCHER)
        }
        val resolveInfos = packageManager.queryIntentActivities(intent, 0)
        val seen = mutableSetOf<String>()
        val list = mutableListOf<Map<String, String>>()
        for (ri in resolveInfos) {
            val pkg = ri.activityInfo?.packageName ?: continue
            if (pkg == packageName || !seen.add(pkg)) continue
            val label = ri.loadLabel(packageManager).toString()
            list.add(mapOf("packageName" to pkg, "appName" to label))
        }
        return list.sortedBy { it["appName"]?.lowercase() }
    }

    private fun buildFullStateJson(): String {
        val root = JSONObject()
        root.put("blockedApps", JSONArray(FocusPrefs.getBlockedApps(this).toList()))
        root.put("blockedWebsites", JSONArray(FocusPrefs.getBlockedWebsites(this).toList()))
        root.put("shortFormConfig", FocusPrefs.getShortFormConfig(this))
        val limitsObj = JSONObject()
        FocusPrefs.getDailyLimits(this).forEach { (k, v) -> limitsObj.put(k, v) }
        root.put("dailyLimits", limitsObj)
        root.put("globalLimitMinutes", FocusPrefs.getGlobalLimitMinutes(this))
        root.put("schedules", FocusPrefs.getSchedules(this))
        root.put("activeSession", FocusPrefs.getActiveSession(this) ?: JSONObject.NULL)
        root.put("history", FocusPrefs.getHistory(this))
        root.put("themeId", FocusPrefs.getThemeId(this))
        return root.toString()
    }
}
