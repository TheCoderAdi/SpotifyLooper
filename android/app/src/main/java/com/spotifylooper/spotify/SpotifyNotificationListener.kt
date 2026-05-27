package com.spotifylooper.spotify

import android.content.Context
import android.content.ComponentName
import android.media.session.MediaController
import android.media.session.MediaSessionManager
import android.media.session.PlaybackState
import android.os.Handler
import android.os.Looper
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification
import android.util.Log
import com.facebook.react.modules.core.DeviceEventManagerModule
import com.spotifylooper.ReactContextHolder

class SpotifyNotificationListener : NotificationListenerService() {

    private var controller: MediaController? = null
    private val handler = Handler(Looper.getMainLooper())
    private var lastTrackId: String? = null

    override fun onNotificationPosted(sbn: StatusBarNotification) {
        Log.d("SpotifyLooper", "Notification from ${sbn.packageName}")

        if (!SpotifyLooperState.enabled) {
            Log.d("SpotifyLooper", "Looper disabled")
            return
        }

        if (sbn.packageName != "com.spotify.music") return

        val manager =
            getSystemService(Context.MEDIA_SESSION_SERVICE) as MediaSessionManager

        try {
            val component = ComponentName(this, SpotifyNotificationListener::class.java)
            val sessions = manager.getActiveSessions(component)
            sessions.forEach {
                if (it.packageName == "com.spotify.music" && controller == null) {
                    controller = it
                    controller?.registerCallback(callback)
                    // Immediately check current playback state and notify JS
                        try {
                            val curState = controller?.playbackState
                            if (curState?.state == PlaybackState.STATE_PLAYING) {
                                startTracking()
                            }
                        } catch (e: Exception) {
                            Log.w("SpotifyLooper", "Failed to read initial playback state", e)
                        }
                    Log.d("SpotifyLooper", "Spotify MediaController registered")
                }
            }
        } catch (se: SecurityException) {
            Log.e("SpotifyLooper", "Missing permission to control media when getting active sessions", se)
            return
        }
    }

    private val callback = object : MediaController.Callback() {
        override fun onPlaybackStateChanged(state: PlaybackState?) {
            if (state?.state == PlaybackState.STATE_PLAYING) {
                startTracking()
            } else {
                handler.removeCallbacksAndMessages(null)
            }
        }
    }

    private fun startTracking() {
        handler.removeCallbacksAndMessages(null)

        handler.post(object : Runnable {
            override fun run() {
                if (!SpotifyLooperState.enabled) return

                val c = controller ?: return
                val state = c.playbackState ?: return
                val meta = c.metadata ?: return

                val trackId = meta.description.mediaId ?: return
                val trackName = meta.description.title?.toString() ?: "Unknown"
                val artistName = meta.description.subtitle?.toString() ?: "Unknown"

                // Try to get raw artist metadata (may be null)
                val rawArtist = try {
                    meta.getString(android.media.MediaMetadata.METADATA_KEY_ARTIST)
                } catch (e: Exception) {
                    null
                }

                // Heuristic detection of ads: title/artist suggesting an ad, missing artist, media id containing "ad",
                // or (optionally) very short duration compared to configured cutoff in SpotifyLooperState.
                val durationCutoffSec = SpotifyLooperState.adDurationCutoffSeconds
                // Read duration early so it can be used in heuristics below. Default to 0 on error.
                val durationMs: Long = try {
                    meta.getLong(android.media.MediaMetadata.METADATA_KEY_DURATION)
                } catch (e: Exception) {
                    0L
                }

                val durationIsShort = try {
                    val durSec = (durationMs / 1000).toInt()
                    durationCutoffSec > 0 && durSec > 0 && durSec <= durationCutoffSec
                } catch (e: Exception) {
                    false
                }

                val isAd = when {
                    trackName.equals("Advertisement", true) -> true
                    trackName.contains("advert", ignoreCase = true) -> true
                    (rawArtist.isNullOrBlank() && (artistName.isBlank() || artistName.equals("Unknown", true))) -> true
                    artistName.equals("Spotify", true) -> true
                    trackId.contains("ad", ignoreCase = true) -> true
                    durationIsShort -> true
                    else -> false
                }

                // Reset when track changes
                if (trackId != lastTrackId) {
                    lastTrackId = trackId
                    SpotifyLooperState.lastLoopTime = 0L
                    Log.d("SpotifyLooper", "New track detected: $trackName")
                }

                // Loop only selected song
                SpotifyLooperState.selectedTrackId?.let { selected ->
                    if (selected != trackId) {
                        handler.postDelayed(this, 500)
                        return
                    }
                }


                val positionMs = state.position

                // Try to extract artwork URI from metadata
                val artwork: String? = try {
                    meta.getString(android.media.MediaMetadata.METADATA_KEY_ALBUM_ART_URI)
                        ?: meta.getString(android.media.MediaMetadata.METADATA_KEY_ART_URI)
                } catch (e: Exception) {
                    null
                }

                if (durationMs <= 0) return

                var remainingMs = durationMs - positionMs
                if (remainingMs < 0) remainingMs = 0

                val remainingSeconds = (remainingMs / 1000).toInt()
                val loopAtMs = SpotifyLooperState.loopSeconds * 1000
                val now = System.currentTimeMillis()

                Log.d(
                    "SpotifyLooper",
                    "Track=$trackName | Artist=$artistName | Remaining=${remainingSeconds}s (pos=$positionMs dur=$durationMs)"
                )

                // Save and emit current state (include ad flag, trackId and artwork)
                try {
                    emitToJS(trackId, trackName, artistName, remainingSeconds, isAd, artwork)
                } catch (e: Exception) {
                    Log.w("SpotifyLooper", "Failed to emit spotifyUpdate", e)
                }

                // Do not attempt to loop ads
                if (!isAd) {
                    // Smooth loop with edge protection; guard the seek with try/catch
                    if (
                        remainingMs in 0..loopAtMs &&
                        now - SpotifyLooperState.lastLoopTime > 1500
                    ) {
                        SpotifyLooperState.lastLoopTime = now
                        Log.d("SpotifyLooper", "🔁 Loop triggered")
                        try {
                            c.transportControls?.seekTo(300)
                            // notify JS that we just looped (UI/haptics)
                            emitLoopTriggered()
                        } catch (e: Exception) {
                            Log.e("SpotifyLooper", "Error while seeking to loop position", e)
                        }
                    }
                } else {
                    Log.d("SpotifyLooper", "Detected ad — skipping loop")
                }

                handler.postDelayed(this, 400)
            }
        })
    }

    private fun emitToJS(trackId: String, song: String, artist: String, remaining: Int, isAd: Boolean, artwork: String?) {
        // Save latest state so we can emit it later if React context isn't ready yet
        SpotifyLooperState.latestTrackId = trackId
        SpotifyLooperState.latestSong = song
        SpotifyLooperState.latestArtist = artist
        SpotifyLooperState.latestRemaining = remaining
        SpotifyLooperState.latestIsAd = isAd
        SpotifyLooperState.latestArtwork = artwork

        val reactContext = ReactContextHolder.reactContext ?: return

        val data = com.facebook.react.bridge.Arguments.createMap().apply {
            putString("trackId", trackId)
            putString("song", song)
            putString("artist", artist)
            putInt("remaining", remaining)
            putBoolean("isAd", isAd)
            artwork?.let { putString("artwork", it) }
        }

        reactContext
            .getJSModule(
                DeviceEventManagerModule.RCTDeviceEventEmitter::class.java
            )
            .emit("spotifyUpdate", data)
    }

    private fun emitLoopTriggered() {
        val reactContext = ReactContextHolder.reactContext ?: return

        try {
            reactContext
                .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
                .emit("spotifyLoopTriggered", null)
        } catch (e: Exception) {
            Log.w("SpotifyLooper", "Failed to emit spotifyLoopTriggered", e)
        }
    }
}
