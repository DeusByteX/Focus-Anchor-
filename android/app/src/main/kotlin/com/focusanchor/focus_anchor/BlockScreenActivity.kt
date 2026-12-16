package com.focusanchor.focus_anchor

import android.app.Activity
import android.content.Intent
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Build
import android.os.Bundle
import android.view.Gravity
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView
import android.window.OnBackInvokedDispatcher

/**
 * Full-screen native block overlay shown when a user opens a blocked app,
 * short-form video feed, or blocked website during an active focus session.
 */
class BlockScreenActivity : Activity() {

    companion object {
        const val EXTRA_REASON = "extra_reason"
        const val EXTRA_TARGET = "extra_target"
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            onBackInvokedDispatcher.registerOnBackInvokedCallback(
                OnBackInvokedDispatcher.PRIORITY_DEFAULT
            ) {
                navigateHome()
            }
        }
        renderContent()
    }

    override fun onNewIntent(intent: Intent?) {
        super.onNewIntent(intent)
        setIntent(intent)
        renderContent()
    }

    private fun renderContent() {
        val reason = intent.getStringExtra(EXTRA_REASON) ?: "Focus Session Active"
        val target = intent.getStringExtra(EXTRA_TARGET) ?: "Distracting App"
        val session = FocusPrefs.getActiveSession(this)
        val remainingSec = session?.optInt("remainingSec", 0) ?: 0
        val isRunning = session?.optBoolean("isRunning", false) ?: false

        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            setBackgroundColor(Color.parseColor("#0B1020"))
            setPadding(64, 96, 64, 96)
        }

        val badge = TextView(this).apply {
            text = "FOCUSANCHOR SHIELD"
            textSize = 12f
            setTextColor(Color.parseColor("#6EE7B7"))
            setTypeface(Typeface.DEFAULT_BOLD)
            letterSpacing = 0.14f
            gravity = Gravity.CENTER
            setPadding(28, 12, 28, 12)
            background = GradientDrawable().apply {
                setColor(Color.parseColor("#132A2E"))
                cornerRadius = 50f
            }
        }

        val title = TextView(this).apply {
            text = "Stay Anchored"
            textSize = 30f
            setTextColor(Color.WHITE)
            setTypeface(Typeface.DEFAULT_BOLD)
            gravity = Gravity.CENTER
            setPadding(0, 40, 0, 16)
        }

        val subtitle = TextView(this).apply {
            text = "$target is blocked right now.\nReason: $reason"
            textSize = 16f
            setTextColor(Color.parseColor("#94A3B8"))
            gravity = Gravity.CENTER
            setPadding(0, 0, 0, 32)
        }

        val timerView = TextView(this).apply {
            text = if (isRunning && remainingSec > 0) {
                val m = remainingSec / 60
                val s = remainingSec % 60
                String.format("%02d:%02d remaining", m, s)
            } else {
                "Focus rule enforced"
            }
            textSize = 18f
            setTextColor(Color.parseColor("#38BDF8"))
            setTypeface(Typeface.MONOSPACE, Typeface.BOLD)
            gravity = Gravity.CENTER
            setPadding(0, 0, 0, 48)
        }

        val backBtn = Button(this).apply {
            text = "Return to FocusAnchor"
            textSize = 15f
            setTextColor(Color.parseColor("#0B1020"))
            setTypeface(Typeface.DEFAULT_BOLD)
            setPadding(48, 28, 48, 28)
            background = GradientDrawable().apply {
                setColor(Color.parseColor("#38BDF8"))
                cornerRadius = 32f
            }
            setOnClickListener {
                val launch = Intent(this@BlockScreenActivity, MainActivity::class.java).apply {
                    flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
                }
                startActivity(launch)
                finish()
            }
        }

        val homeBtn = Button(this).apply {
            text = "Go to Home Screen"
            textSize = 14f
            setTextColor(Color.parseColor("#CBD5E1"))
            background = GradientDrawable().apply {
                setColor(Color.TRANSPARENT)
                setStroke(2, Color.parseColor("#334155"))
                cornerRadius = 32f
            }
            setPadding(48, 24, 48, 24)
            setOnClickListener {
                val home = Intent(Intent.ACTION_MAIN).apply {
                    addCategory(Intent.CATEGORY_HOME)
                    flags = Intent.FLAG_ACTIVITY_NEW_TASK
                }
                startActivity(home)
                finish()
            }
        }

        val spacer = LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT,
            LinearLayout.LayoutParams.WRAP_CONTENT
        ).apply { topMargin = 24 }

        root.addView(badge)
        root.addView(title)
        root.addView(subtitle)
        root.addView(timerView)
        root.addView(backBtn, LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT,
            LinearLayout.LayoutParams.WRAP_CONTENT
        ))
        root.addView(homeBtn, spacer)

        setContentView(root)
    }

    private fun navigateHome() {
        val home = Intent(Intent.ACTION_MAIN).apply {
            addCategory(Intent.CATEGORY_HOME)
            flags = Intent.FLAG_ACTIVITY_NEW_TASK
        }
        startActivity(home)
        finish()
    }

    @Deprecated("Deprecated in Java")
    override fun onBackPressed() {
        navigateHome()
    }
}
