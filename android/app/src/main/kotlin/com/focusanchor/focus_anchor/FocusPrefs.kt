package com.focusanchor.focus_anchor

import android.content.Context
import android.content.SharedPreferences
import org.json.JSONArray
import org.json.JSONObject
import java.util.Calendar

/**
 * Thread-safe local persistence backed by private SharedPreferences.
 * Stores blocker rules, schedules, active timer state, and session history.
 */
object FocusPrefs {
    private const val PREFS_NAME = "focus_anchor_prefs"

    private const val KEY_BLOCKED_APPS = "blocked_apps"
    private const val KEY_BLOCKED_WEBSITES = "blocked_websites"
    private const val KEY_SHORT_FORM_CONFIG = "short_form_config"
    private const val KEY_DAILY_LIMITS = "daily_limits"
    private const val KEY_GLOBAL_LIMIT_MIN = "global_limit_minutes"
    private const val KEY_SCHEDULES = "schedules"
    private const val KEY_ACTIVE_SESSION = "active_session"
    private const val KEY_HISTORY = "session_history"
    private const val KEY_THEME_ID = "theme_id"
    private const val KEY_UPDATE_FEED_URL = "update_feed_url"
    private const val DEFAULT_UPDATE_FEED_URL =
        "https://focus-anchor.vercel.app/update.json"

    val FALLBACK_UPDATE_FEED_URLS = listOf(
        "https://focus-anchor.vercel.app/update.json",
        "https://raw.githubusercontent.com/DeusByteX/Focus-Anchor-/main/website/update.json"
    )

    private fun prefs(context: Context): SharedPreferences =
        context.applicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)

    fun getBlockedApps(context: Context): Set<String> =
        prefs(context).getStringSet(KEY_BLOCKED_APPS, emptySet())?.toSet() ?: emptySet()

    fun setBlockedApps(context: Context, packages: Set<String>) {
        prefs(context).edit().putStringSet(KEY_BLOCKED_APPS, packages.toSet()).apply()
    }

    fun getBlockedWebsites(context: Context): Set<String> =
        prefs(context).getStringSet(KEY_BLOCKED_WEBSITES, emptySet())?.toSet() ?: emptySet()

    fun setBlockedWebsites(context: Context, domains: Set<String>) {
        val cleaned = domains.map { it.trim().lowercase() }.filter { it.isNotEmpty() }.toSet()
        prefs(context).edit().putStringSet(KEY_BLOCKED_WEBSITES, cleaned).apply()
    }

    fun getShortFormConfig(context: Context): JSONObject {
        val raw = prefs(context).getString(KEY_SHORT_FORM_CONFIG, null)
        return if (raw != null) {
            runCatching { JSONObject(raw) }.getOrElse { defaultShortFormConfig() }
        } else {
            defaultShortFormConfig()
        }
    }

    private fun defaultShortFormConfig(): JSONObject = JSONObject().apply {
        put("blockYouTubeShorts", true)
        put("blockInstagramReels", true)
        put("blockFacebookReels", true)
        put("blockSnapchatSpotlight", true)
        put("youtubeStudyMode", false)
        put("blockWebsites", true)
    }

    fun setShortFormConfig(context: Context, json: JSONObject) {
        prefs(context).edit().putString(KEY_SHORT_FORM_CONFIG, json.toString()).apply()
    }

    fun getDailyLimits(context: Context): Map<String, Int> {
        val raw = prefs(context).getString(KEY_DAILY_LIMITS, null) ?: return emptyMap()
        return runCatching {
            val obj = JSONObject(raw)
            val map = mutableMapOf<String, Int>()
            for (k in obj.keys()) {
                val mins = obj.optInt(k, 0)
                if (mins > 0) map[k] = mins
            }
            map
        }.getOrElse { emptyMap() }
    }

    fun setDailyLimits(context: Context, limits: Map<String, Int>) {
        val obj = JSONObject()
        limits.forEach { (k, v) -> if (v > 0) obj.put(k, v) }
        prefs(context).edit().putString(KEY_DAILY_LIMITS, obj.toString()).apply()
    }

    fun getGlobalLimitMinutes(context: Context): Int =
        prefs(context).getInt(KEY_GLOBAL_LIMIT_MIN, 0)

    fun setGlobalLimitMinutes(context: Context, minutes: Int) {
        prefs(context).edit().putInt(KEY_GLOBAL_LIMIT_MIN, minutes.coerceAtLeast(0)).apply()
    }

    fun getSchedules(context: Context): JSONArray {
        val raw = prefs(context).getString(KEY_SCHEDULES, null) ?: return JSONArray()
        return runCatching { JSONArray(raw) }.getOrElse { JSONArray() }
    }

    fun setSchedules(context: Context, schedules: JSONArray) {
        prefs(context).edit().putString(KEY_SCHEDULES, schedules.toString()).apply()
    }

    /**
     * Checks whether any enabled recurring schedule is currently active at this exact minute.
     */
    fun getActiveScheduleBlockedApps(context: Context): Set<String> {
        val schedules = getSchedules(context)
        if (schedules.length() == 0) return emptySet()

        val cal = Calendar.getInstance()
        // Calendar.DAY_OF_WEEK: Sun=1..Sat=7 -> map to Mon=1..Sun=7
        val dow = cal.get(Calendar.DAY_OF_WEEK)
        val isoDay = if (dow == Calendar.SUNDAY) 7 else dow - 1
        val nowMinutes = cal.get(Calendar.HOUR_OF_DAY) * 60 + cal.get(Calendar.MINUTE)

        val result = mutableSetOf<String>()
        for (i in 0 until schedules.length()) {
            val s = schedules.optJSONObject(i) ?: continue
            if (!s.optBoolean("enabled", true)) continue
            val days = s.optJSONArray("days") ?: continue
            var dayMatches = false
            for (d in 0 until days.length()) {
                if (days.optInt(d) == isoDay) {
                    dayMatches = true
                    break
                }
            }
            if (!dayMatches) continue

            val startMin = s.optInt("startMinutes", -1)
            val endMin = s.optInt("endMinutes", -1)
            if (startMin < 0 || endMin < 0) continue

            val inWindow = if (startMin <= endMin) {
                nowMinutes in startMin until endMin
            } else {
                // Overnight schedule (e.g. 22:00 to 06:00)
                nowMinutes >= startMin || nowMinutes < endMin
            }
            if (inWindow) {
                val pkgs = s.optJSONArray("packages")
                if (pkgs != null && pkgs.length() > 0) {
                    for (p in 0 until pkgs.length()) {
                        pkgs.optString(p).takeIf { it.isNotEmpty() }?.let { result.add(it) }
                    }
                } else {
                    result.addAll(getBlockedApps(context))
                }
            }
        }
        return result
    }

    fun getActiveSession(context: Context): JSONObject? {
        val raw = prefs(context).getString(KEY_ACTIVE_SESSION, null) ?: return null
        return runCatching { JSONObject(raw) }.getOrNull()
    }

    fun saveActiveSession(context: Context, session: JSONObject?) {
        val editor = prefs(context).edit()
        if (session == null) {
            editor.remove(KEY_ACTIVE_SESSION)
        } else {
            editor.putString(KEY_ACTIVE_SESSION, session.toString())
        }
        editor.apply()
    }

    fun incrementBlockedAttempts(context: Context): Int {
        val session = getActiveSession(context) ?: return 0
        val next = session.optInt("blockedAttempts", 0) + 1
        session.put("blockedAttempts", next)
        saveActiveSession(context, session)
        return next
    }

    fun getHistory(context: Context): JSONArray {
        val raw = prefs(context).getString(KEY_HISTORY, null) ?: return JSONArray()
        return runCatching { JSONArray(raw) }.getOrElse { JSONArray() }
    }

    fun appendHistory(context: Context, entry: JSONObject) {
        val arr = getHistory(context)
        val id = entry.optString("id", "")
        for (i in 0 until arr.length()) {
            if (arr.optJSONObject(i)?.optString("id") == id && id.isNotEmpty()) {
                return
            }
        }
        arr.put(entry)
        // Keep last 200 sessions
        val trimmed = JSONArray()
        val start = (arr.length() - 200).coerceAtLeast(0)
        for (i in start until arr.length()) {
            trimmed.put(arr.get(i))
        }
        prefs(context).edit().putString(KEY_HISTORY, trimmed.toString()).apply()
    }

    fun getThemeId(context: Context): String =
        prefs(context).getString(KEY_THEME_ID, "midnight") ?: "midnight"

    fun setThemeId(context: Context, themeId: String) {
        prefs(context).edit().putString(KEY_THEME_ID, themeId).apply()
    }

    fun getUpdateFeedUrl(context: Context): String {
        val saved = prefs(context).getString(KEY_UPDATE_FEED_URL, null)
        return if (saved.isNullOrBlank()) DEFAULT_UPDATE_FEED_URL else saved
    }

    fun setUpdateFeedUrl(context: Context, url: String) {
        prefs(context).edit().putString(KEY_UPDATE_FEED_URL, url.trim()).apply()
    }
}
