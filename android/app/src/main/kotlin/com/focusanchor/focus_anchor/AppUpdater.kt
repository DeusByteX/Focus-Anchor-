package com.focusanchor.focus_anchor

import android.content.Context
import android.content.Intent
import android.content.pm.PackageInfo
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import androidx.core.content.FileProvider
import org.json.JSONObject
import java.io.File
import java.io.FileOutputStream
import java.net.HttpURLConnection
import java.net.URL
import java.security.MessageDigest
import java.util.concurrent.Executors

/**
 * Handles HTTPS-only update checks, signature-verified APK downloads, and
 * launching the Android system package installer via FileProvider.
 */
object AppUpdater {

    private val executor = Executors.newSingleThreadExecutor()
    private val mainHandler = Handler(Looper.getMainLooper())

    fun getInstalledVersion(context: Context): Pair<Long, String> {
        val info = getPackageInfoCompat(context, context.packageName)
        val code = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            info.longVersionCode
        } else {
            @Suppress("DEPRECATION")
            info.versionCode.toLong()
        }
        val name = info.versionName ?: "1.0.0"
        return code to name
    }

    fun canRequestPackageInstalls(context: Context): Boolean {
        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            context.packageManager.canRequestPackageInstalls()
        } else {
            true
        }
    }

    fun openInstallUnknownAppsSettings(context: Context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val intent = Intent(
                Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                Uri.parse("package:${context.packageName}")
            ).apply {
                flags = Intent.FLAG_ACTIVITY_NEW_TASK
            }
            context.startActivity(intent)
        }
    }

    fun checkForUpdate(
        context: Context,
        feedUrl: String,
        callback: (Map<String, Any?>) -> Unit
    ) {
        val candidates = if (feedUrl.isNotBlank() &&
            !FocusPrefs.FALLBACK_UPDATE_FEED_URLS.contains(feedUrl.trim())
        ) {
            listOf(feedUrl.trim()) + FocusPrefs.FALLBACK_UPDATE_FEED_URLS
        } else {
            FocusPrefs.FALLBACK_UPDATE_FEED_URLS
        }

        executor.execute {
            var lastError = "Update check failed"
            for (candidate in candidates) {
                val trimmed = candidate.trim()
                if (!trimmed.startsWith("https://", ignoreCase = true)) continue
                try {
                    val conn = (URL(trimmed).openConnection() as HttpURLConnection).apply {
                        connectTimeout = 8000
                        readTimeout = 8000
                        setRequestProperty("Accept", "application/json")
                        setRequestProperty("User-Agent", "FocusAnchor-Updater")
                    }
                    val code = conn.responseCode
                    if (code !in 200..299) {
                        lastError = "Server returned HTTP $code"
                        continue
                    }
                    val body = conn.inputStream.bufferedReader().use { it.readText() }
                    val json = JSONObject(body)

                    val (currentCode, currentName) = getInstalledVersion(context)
                    val parsed = parseManifest(json, currentCode)
                    val latestCode = parsed.first
                    val latestName = parsed.second
                    val rawApkUrl = parsed.third
                    val apkUrl = if (rawApkUrl.isNotBlank() &&
                        !rawApkUrl.startsWith("http://", ignoreCase = true) &&
                        !rawApkUrl.startsWith("https://", ignoreCase = true)
                    ) {
                        URL(URL(trimmed), rawApkUrl).toString()
                    } else {
                        rawApkUrl
                    }
                    val notes = parsed.fourth

                    val hasUpdate = apkUrl.startsWith("https://", ignoreCase = true) &&
                        (latestCode > currentCode || isNewerSemver(latestName, currentName))

                    mainHandler.post {
                        callback(
                            mapOf(
                                "hasUpdate" to hasUpdate,
                                "currentVersionCode" to currentCode,
                                "currentVersionName" to currentName,
                                "latestVersionCode" to latestCode,
                                "latestVersionName" to latestName,
                                "apkUrl" to apkUrl,
                                "notes" to notes
                            )
                        )
                    }
                    return@execute
                } catch (e: Exception) {
                    lastError = e.message ?: "Update check failed"
                }
            }
            mainHandler.post {
                callback(mapOf("error" to lastError))
            }
        }
    }

    private data class Quad(
        val first: Long,
        val second: String,
        val third: String,
        val fourth: String
    )

    private fun parseManifest(json: JSONObject, currentCode: Long): Quad {
        // Format A: Custom update.json
        if (json.has("apkUrl")) {
            val code = json.optLong("versionCode", currentCode)
            val name = json.optString("versionName", "1.0.0")
            val apkUrl = json.optString("apkUrl", "")
            val notes = json.optString("notes", "")
            return Quad(code, name, apkUrl, notes)
        }

        // Format B: GitHub Releases API (/releases/latest)
        val tag = json.optString("tag_name", "").removePrefix("v").removePrefix("V")
        val notes = json.optString("body", "")
        var apkUrl = ""
        val assets = json.optJSONArray("assets")
        if (assets != null) {
            for (i in 0 until assets.length()) {
                val a = assets.optJSONObject(i) ?: continue
                val url = a.optString("browser_download_url", "")
                if (url.endsWith(".apk", ignoreCase = true)) {
                    apkUrl = url
                    break
                }
            }
        }
        return Quad(currentCode, tag.ifEmpty { "1.0.0" }, apkUrl, notes)
    }

    private fun isNewerSemver(latest: String, current: String): Boolean {
        val lParts = latest.split(".").map { it.filter(Char::isDigit).toIntOrNull() ?: 0 }
        val cParts = current.split(".").map { it.filter(Char::isDigit).toIntOrNull() ?: 0 }
        val maxLen = maxOf(lParts.size, cParts.size)
        for (i in 0 until maxLen) {
            val l = lParts.getOrElse(i) { 0 }
            val c = cParts.getOrElse(i) { 0 }
            if (l != c) return l > c
        }
        return false
    }

    fun downloadAndInstall(
        context: Context,
        apkUrl: String,
        onProgress: (Map<String, Any?>) -> Unit
    ) {
        if (!apkUrl.startsWith("https://", ignoreCase = true)) {
            mainHandler.post {
                onProgress(mapOf("status" to "error", "error" to "APK URL must use https://"))
            }
            return
        }

        executor.execute {
            try {
                mainHandler.post {
                    onProgress(mapOf("status" to "downloading", "progress" to 0))
                }
                val updatesDir = File(context.cacheDir, "updates").apply { mkdirs() }
                val apkFile = File(updatesDir, "FocusAnchor-update.apk")
                if (apkFile.exists()) apkFile.delete()

                val conn = (URL(apkUrl).openConnection() as HttpURLConnection).apply {
                    connectTimeout = 15000
                    readTimeout = 30000
                    instanceFollowRedirects = true
                    setRequestProperty("User-Agent", "FocusAnchor-Updater")
                }
                val respCode = conn.responseCode
                if (respCode !in 200..299) {
                    mainHandler.post {
                        onProgress(mapOf("status" to "error", "error" to "Download failed (HTTP $respCode)"))
                    }
                    return@execute
                }

                val totalBytes = conn.contentLengthLong
                var downloaded = 0L
                var lastPct = -1
                conn.inputStream.use { input ->
                    FileOutputStream(apkFile).use { out ->
                        val buf = ByteArray(16384)
                        while (true) {
                            val read = input.read(buf)
                            if (read <= 0) break
                            out.write(buf, 0, read)
                            downloaded += read
                            if (totalBytes > 0) {
                                val pct = ((downloaded * 100) / totalBytes).toInt().coerceIn(0, 100)
                                if (pct != lastPct) {
                                    lastPct = pct
                                    mainHandler.post {
                                        onProgress(mapOf("status" to "downloading", "progress" to pct))
                                    }
                                }
                            }
                        }
                    }
                }

                mainHandler.post {
                    onProgress(mapOf("status" to "verifying", "progress" to 100))
                }

                if (!verifyApkSignatureMatches(context, apkFile)) {
                    apkFile.delete()
                    mainHandler.post {
                        onProgress(
                            mapOf(
                                "status" to "error",
                                "error" to "Update blocked: APK package or signing key does not match FocusAnchor."
                            )
                        )
                    }
                    return@execute
                }

                val uri = FileProvider.getUriForFile(
                    context,
                    "${context.packageName}.fileprovider",
                    apkFile
                )
                val installIntent = Intent(Intent.ACTION_VIEW).apply {
                    setDataAndType(uri, "application/vnd.android.package-archive")
                    flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_GRANT_READ_URI_PERMISSION
                }

                mainHandler.post {
                    onProgress(mapOf("status" to "ready", "progress" to 100))
                    context.startActivity(installIntent)
                }
            } catch (e: Exception) {
                mainHandler.post {
                    onProgress(mapOf("status" to "error", "error" to (e.message ?: "Download failed")))
                }
            }
        }
    }

    private fun verifyApkSignatureMatches(context: Context, apkFile: File): Boolean {
        val pm = context.packageManager
        val flags = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            PackageManager.GET_SIGNING_CERTIFICATES
        } else {
            @Suppress("DEPRECATION")
            PackageManager.GET_SIGNATURES
        }

        val archiveInfo = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            pm.getPackageArchiveInfo(apkFile.absolutePath, PackageManager.PackageInfoFlags.of(flags.toLong()))
        } else {
            @Suppress("DEPRECATION")
            pm.getPackageArchiveInfo(apkFile.absolutePath, flags)
        } ?: return false

        if (archiveInfo.packageName != context.packageName) return false

        val installedInfo = getPackageInfoCompat(context, context.packageName, includeSignatures = true)
        val installedDigests = extractCertSha256(installedInfo)
        val archiveDigests = extractCertSha256(archiveInfo)
        return installedDigests.isNotEmpty() && installedDigests == archiveDigests
    }

    private fun getPackageInfoCompat(
        context: Context,
        pkg: String,
        includeSignatures: Boolean = false
    ): PackageInfo {
        val pm = context.packageManager
        val flags = if (!includeSignatures) {
            0
        } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            PackageManager.GET_SIGNING_CERTIFICATES
        } else {
            @Suppress("DEPRECATION")
            PackageManager.GET_SIGNATURES
        }
        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            pm.getPackageInfo(pkg, PackageManager.PackageInfoFlags.of(flags.toLong()))
        } else {
            @Suppress("DEPRECATION")
            pm.getPackageInfo(pkg, flags)
        }
    }

    private fun extractCertSha256(info: PackageInfo): Set<String> {
        val sigs = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            val signingInfo = info.signingInfo ?: return emptySet()
            if (signingInfo.hasMultipleSigners()) {
                signingInfo.apkContentsSigners
            } else {
                signingInfo.signingCertificateHistory
            }
        } else {
            @Suppress("DEPRECATION")
            info.signatures
        } ?: return emptySet()

        val md = MessageDigest.getInstance("SHA-256")
        return sigs.map { sig ->
            md.digest(sig.toByteArray()).joinToString("") { "%02x".format(it) }
        }.toSet()
    }
}
