package com.focusanchor.focus_anchor

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import org.json.JSONObject
import java.util.UUID

/**
 * Foreground service running the active focus timer with Android 14+ specialUse
 * foreground service compliance and live state streaming to Flutter.
 */
class FocusTimerService : Service() {

    companion object {
        const val ACTION_START = "com.focusanchor.focus_anchor.START"
        const val ACTION_PAUSE = "com.focusanchor.focus_anchor.PAUSE"
        const val ACTION_RESUME = "com.focusanchor.focus_anchor.RESUME"
        const val ACTION_STOP = "com.focusanchor.focus_anchor.STOP"

        const val EXTRA_DURATION_SEC = "duration_sec"
        const val EXTRA_MODE = "mode"
        const val EXTRA_STRICT_MODE = "strict_mode"
        const val EXTRA_LABEL = "label"

        private const val CHANNEL_ID = "focus_timer_channel"
        private const val NOTIF_ID = 1001

        var onTimerTick: ((JSONObject?) -> Unit)? = null
    }

    private val handler = Handler(Looper.getMainLooper())
    private var isTicking = false

    private val tickRunnable = object : Runnable {
        override fun run() {
            val session = FocusPrefs.getActiveSession(this@FocusTimerService)
            if (session == null || !session.optBoolean("isRunning", false)) {
                stopForegroundAndSelf()
                return
            }

            if (!session.optBoolean("isPaused", false)) {
                val mode = session.optString("mode", "countdown")
                val elapsed = session.optInt("elapsedSec", 0) + 1
                session.put("elapsedSec", elapsed)

                if (mode == "stopwatch") {
                    FocusPrefs.saveActiveSession(this@FocusTimerService, session)
                    updateNotification(session)
                    onTimerTick?.invoke(session)
                } else {
                    val remaining = (session.optInt("remainingSec", 0) - 1).coerceAtLeast(0)
                    session.put("remainingSec", remaining)
                    FocusPrefs.saveActiveSession(this@FocusTimerService, session)
                    updateNotification(session)
                    onTimerTick?.invoke(session)

                    if (remaining <= 0) {
                        completeSession(session, completed = true)
                        return
                    }
                }
            }
            handler.postDelayed(this, 1000L)
        }
    }

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onCreate() {
        super.onCreate()
        ensureChannel()
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        when (intent?.action) {
            ACTION_START -> {
                val durationSec = intent.getIntExtra(EXTRA_DURATION_SEC, 1500)
                val mode = intent.getStringExtra(EXTRA_MODE) ?: "countdown"
                val strictMode = intent.getBooleanExtra(EXTRA_STRICT_MODE, false)
                val label = intent.getStringExtra(EXTRA_LABEL) ?: "Focus Session"

                val session = JSONObject().apply {
                    put("sessionId", UUID.randomUUID().toString())
                    put("isRunning", true)
                    put("isPaused", false)
                    put("mode", mode)
                    put("label", label)
                    put("totalSec", durationSec)
                    put("remainingSec", if (mode == "stopwatch") 0 else durationSec)
                    put("elapsedSec", 0)
                    put("strictMode", strictMode)
                    put("blockedAttempts", 0)
                    put("startedAtMs", System.currentTimeMillis())
                }
                FocusPrefs.saveActiveSession(this, session)
                startForegroundCompat(buildNotification(session))
                startTicker()
                onTimerTick?.invoke(session)
            }
            ACTION_PAUSE -> {
                val session = FocusPrefs.getActiveSession(this)
                if (session != null) {
                    session.put("isPaused", true)
                    FocusPrefs.saveActiveSession(this, session)
                    updateNotification(session)
                    onTimerTick?.invoke(session)
                }
            }
            ACTION_RESUME -> {
                val session = FocusPrefs.getActiveSession(this)
                if (session != null) {
                    session.put("isPaused", false)
                    FocusPrefs.saveActiveSession(this, session)
                    updateNotification(session)
                    startTicker()
                    onTimerTick?.invoke(session)
                }
            }
            ACTION_STOP -> {
                val session = FocusPrefs.getActiveSession(this)
                if (session != null) {
                    val elapsed = session.optInt("elapsedSec", 0)
                    if (elapsed >= 60) {
                        completeSession(session, completed = false)
                    } else {
                        FocusPrefs.saveActiveSession(this, null)
                        onTimerTick?.invoke(null)
                        stopForegroundAndSelf()
                    }
                } else {
                    stopForegroundAndSelf()
                }
            }
            else -> {
                // Service restarted by system (START_STICKY with null intent)
                val session = FocusPrefs.getActiveSession(this)
                if (session != null && session.optBoolean("isRunning", false)) {
                    startForegroundCompat(buildNotification(session))
                    if (!session.optBoolean("isPaused", false)) {
                        startTicker()
                    }
                    onTimerTick?.invoke(session)
                } else {
                    stopForegroundAndSelf()
                }
            }
        }
        return START_STICKY
    }

    private fun startTicker() {
        if (!isTicking) {
            isTicking = true
            handler.removeCallbacks(tickRunnable)
            handler.postDelayed(tickRunnable, 1000L)
        }
    }

    private fun completeSession(session: JSONObject, completed: Boolean) {
        val entry = JSONObject().apply {
            put("id", session.optString("sessionId", UUID.randomUUID().toString()))
            put("label", session.optString("label", "Focus Session"))
            put("mode", session.optString("mode", "countdown"))
            put("durationSec", session.optInt("elapsedSec", 0))
            put("targetSec", session.optInt("totalSec", 0))
            put("blockedAttempts", session.optInt("blockedAttempts", 0))
            put("completed", completed)
            put("timestampMs", System.currentTimeMillis())
        }
        FocusPrefs.appendHistory(this, entry)
        FocusPrefs.saveActiveSession(this, null)
        onTimerTick?.invoke(null)
        if (completed) {
            showCompletionNotification(entry.optInt("durationSec", 0) / 60)
        }
        stopForegroundAndSelf()
    }

    private fun stopForegroundAndSelf() {
        isTicking = false
        handler.removeCallbacks(tickRunnable)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
            stopForeground(STOP_FOREGROUND_REMOVE)
        } else {
            @Suppress("DEPRECATION")
            stopForeground(true)
        }
        stopSelf()
    }

    private fun startForegroundCompat(notification: Notification) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
            startForeground(
                NOTIF_ID,
                notification,
                ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE
            )
        } else {
            startForeground(NOTIF_ID, notification)
        }
    }

    private fun ensureChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val nm = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            val channel = NotificationChannel(
                CHANNEL_ID,
                "Focus Timer",
                NotificationManager.IMPORTANCE_LOW
            ).apply {
                description = "Shows active focus session countdown"
            }
            nm.createNotificationChannel(channel)
        }
    }

    private fun buildNotification(session: JSONObject): Notification {
        val openIntent = Intent(this, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_SINGLE_TOP
        }
        val pi = PendingIntent.getActivity(
            this,
            0,
            openIntent,
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
        )

        val mode = session.optString("mode", "countdown")
        val sec = if (mode == "stopwatch") session.optInt("elapsedSec", 0) else session.optInt("remainingSec", 0)
        val paused = session.optBoolean("isPaused", false)
        val timeText = String.format("%02d:%02d", sec / 60, sec % 60)
        val status = if (paused) "Paused" else "Focusing"

        val builder = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            Notification.Builder(this, CHANNEL_ID)
        } else {
            @Suppress("DEPRECATION")
            Notification.Builder(this)
        }
        return builder
            .setContentTitle("FocusAnchor • $status")
            .setContentText("$timeText • ${session.optString("label", "Deep Work")}")
            .setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
            .setContentIntent(pi)
            .setOnlyAlertOnce(true)
            .setOngoing(true)
            .build()
    }

    private fun updateNotification(session: JSONObject) {
        val nm = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        nm.notify(NOTIF_ID, buildNotification(session))
    }

    private fun showCompletionNotification(minutes: Int) {
        val nm = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        val builder = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            Notification.Builder(this, CHANNEL_ID)
        } else {
            @Suppress("DEPRECATION")
            Notification.Builder(this)
        }
        val notif = builder
            .setContentTitle("Focus Session Complete")
            .setContentText("Great work! You stayed anchored for $minutes min.")
            .setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
            .setAutoCancel(true)
            .build()
        nm.notify(NOTIF_ID + 1, notif)
    }
}
