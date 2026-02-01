package com.spotifylooper.spotify

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.Service
import android.content.Intent
import android.os.Build
import android.os.IBinder
import androidx.core.app.NotificationCompat
import com.spotifylooper.R

class SpotifyForegroundService : Service() {

    override fun onCreate() {
        super.onCreate()
        try {
            startForeground(1, createNotification())
        } catch (e: Exception) {
            // Defensive: log and recover if system refuses startForeground (missing permission or other issue)
            android.util.Log.e("SpotifyLooper", "Failed to start foreground service", e)
        }
    }

    private fun createNotification(): Notification {
        val channelId = "spotify_loop_channel"

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                channelId,
                "Spotify Smart Loop",
                NotificationManager.IMPORTANCE_LOW
            )
            val manager = getSystemService(NotificationManager::class.java)
            manager.createNotificationChannel(channel)
        }

        return NotificationCompat.Builder(this, channelId)
            .setContentTitle("Spotify Smart Loop")
            .setContentText("Looping last 5 seconds")
            .setSmallIcon(R.mipmap.ic_launcher)
            .build()
    }

    override fun onBind(intent: Intent?): IBinder? = null
}
