package com.spotifylooper

import android.content.Intent
import android.content.Context
import android.media.session.PlaybackState
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.spotifylooper.spotify.SpotifyForegroundService
import com.spotifylooper.spotify.SpotifyLooperState
import com.spotifylooper.ReactContextHolder
import android.provider.Settings
import android.content.ComponentName
import com.facebook.react.modules.core.DeviceEventManagerModule
import com.facebook.react.bridge.Arguments
import android.util.Log
import androidx.core.content.ContextCompat


class SpotifyLooperModule(
    private val reactContext: ReactApplicationContext
) : ReactContextBaseJavaModule(reactContext) {

    init {
        ReactContextHolder.reactContext = reactContext
        // If the notification listener already observed a track before RN was ready,
        // emit that pending update now so JS shows the current song immediately.
        try {
            SpotifyLooperState.latestSong?.let { song ->
                val data = Arguments.createMap().apply {
                    SpotifyLooperState.latestTrackId?.let { t ->
                        putString("trackId", t)
                    }
                        SpotifyLooperState.latestArtwork?.let { a ->
                            putString("artwork", a)
                        }
                    putString("song", SpotifyLooperState.latestSong)
                    putString("artist", SpotifyLooperState.latestArtist)

                    SpotifyLooperState.latestRemaining?.let { rem ->
                        putInt("remaining", rem)
                    } ?: putNull("remaining")

                    SpotifyLooperState.latestIsAd?.let { isAd ->
                        putBoolean("isAd", isAd)
                    } ?: putNull("isAd")
                }

                reactContext
                    .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
                    .emit("spotifyUpdate", data)
            }
        } catch (e: Exception) {
            Log.w("SpotifyLooper", "Failed to emit pending spotifyUpdate to JS", e)
        }
    }


    override fun getName(): String = "SpotifyLooper"

    @ReactMethod
    fun playPauseToggle() {
        try {
            val manager = reactContext.getSystemService(Context.MEDIA_SESSION_SERVICE) as android.media.session.MediaSessionManager
            val component = ComponentName(reactContext, "com.spotifylooper.spotify.SpotifyNotificationListener")
            val sessions = try { manager.getActiveSessions(component) } catch (e: Exception) { listOf() }
            sessions.forEach { mc ->
                if (mc.packageName == "com.spotify.music") {
                    try {
                        val state = mc.playbackState
                        if (state?.state == PlaybackState.STATE_PLAYING) {
                            mc.transportControls.pause()
                        } else {
                            mc.transportControls.play()
                        }
                    } catch (e: Exception) {
                        android.util.Log.w("SpotifyLooper", "Failed to toggle play/pause", e)
                    }
                }
            }
        } catch (e: Exception) {
            android.util.Log.w("SpotifyLooper", "Error toggling play/pause", e)
        }
    }

    @ReactMethod
    fun skipToNext() {
        try {
            val manager = reactContext.getSystemService(Context.MEDIA_SESSION_SERVICE) as android.media.session.MediaSessionManager
            val component = ComponentName(reactContext, "com.spotifylooper.spotify.SpotifyNotificationListener")
            val sessions = try { manager.getActiveSessions(component) } catch (e: Exception) { listOf() }
            sessions.forEach { mc ->
                if (mc.packageName == "com.spotify.music") {
                    try { mc.transportControls.skipToNext() } catch (e: Exception) { android.util.Log.w("SpotifyLooper", "Failed to skipToNext", e) }
                }
            }
        } catch (e: Exception) {
            android.util.Log.w("SpotifyLooper", "Error skipping to next", e)
        }
    }

    @ReactMethod
    fun skipToPrevious() {
        try {
            val manager = reactContext.getSystemService(Context.MEDIA_SESSION_SERVICE) as android.media.session.MediaSessionManager
            val component = ComponentName(reactContext, "com.spotifylooper.spotify.SpotifyNotificationListener")
            val sessions = try { manager.getActiveSessions(component) } catch (e: Exception) { listOf() }
            sessions.forEach { mc ->
                if (mc.packageName == "com.spotify.music") {
                    try { mc.transportControls.skipToPrevious() } catch (e: Exception) { android.util.Log.w("SpotifyLooper", "Failed to skipToPrevious", e) }
                }
            }
        } catch (e: Exception) {
            android.util.Log.w("SpotifyLooper", "Error skipping to previous", e)
        }
    }

    // React Native's NativeEventEmitter expects the native module to implement
    // addListener and removeListeners. Provide no-op implementations so JS can
    // subscribe/unsubscribe without warnings.
    @ReactMethod
    fun addListener(eventName: String) {
        // Required for RN event emitter; keep empty.
    }

    @ReactMethod
    fun removeListeners(count: Int) {
        // Required for RN event emitter; keep empty.
    }

    @ReactMethod
    fun setEnabled(value: Boolean) {
        try {
            SpotifyLooperState.enabled = value

            val intent = Intent(reactContext, SpotifyForegroundService::class.java)

            if (value) {
                // Use ContextCompat.startForegroundService for better compatibility
                // This forwards to startForegroundService on API >= 26 and startService on older OS.
                try {
                    ContextCompat.startForegroundService(reactContext, intent)
                } catch (e: Exception) {
                    // Fallback to startService if the compatibility helper fails for any reason
                    android.util.Log.w(
                        "SpotifyLooper",
                        "ContextCompat.startForegroundService failed, falling back to startService",
                        e
                    )
                    reactContext.startService(intent)
                }
            } else {
                reactContext.stopService(intent)
            }
        } catch (e: Exception) {
            android.util.Log.e(
                "SpotifyLooper",
                "Error toggling foreground service",
                e
            )
        }
    }


    @ReactMethod
    fun openNotificationAccessSettings() {
        val intent = Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS)
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        reactContext.startActivity(intent)
    }

    @ReactMethod
    fun isNotificationAccessGranted(promise: com.facebook.react.bridge.Promise) {
        val enabledListeners =
            Settings.Secure.getString(
                reactContext.contentResolver,
                "enabled_notification_listeners"
            ) ?: ""

        val component = ComponentName(
            reactContext,
            "com.spotifylooper.spotify.SpotifyNotificationListener"
        ).flattenToString()

        promise.resolve(enabledListeners.contains(component))
    }


    @ReactMethod
    fun setLoopSeconds(seconds: Int) {
        SpotifyLooperState.loopSeconds = seconds
    }

    @ReactMethod
    fun setAdDurationCutoff(seconds: Int) {
        // 0 disables duration-based ad detection
        SpotifyLooperState.adDurationCutoffSeconds = seconds
    }

    @ReactMethod
    fun selectCurrentSong(trackId: String) {
        SpotifyLooperState.selectedTrackId = trackId
    }

    @ReactMethod
    fun clearSelectedSong() {
        SpotifyLooperState.selectedTrackId = null
    }
}
