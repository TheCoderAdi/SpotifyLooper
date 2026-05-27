package com.spotifylooper.spotify

object SpotifyLooperState {
    @Volatile var enabled: Boolean = false

    @Volatile var loopSeconds: Int = 5

    @Volatile var selectedTrackId: String? = null

    @Volatile var lastLoopTime: Long = 0L

    // Latest observed track info (kept so we can emit to JS when React context becomes available)
    @Volatile var latestSong: String? = null
    @Volatile var latestArtist: String? = null
    @Volatile var latestRemaining: Int? = null
    @Volatile var latestIsAd: Boolean? = null
    @Volatile var latestTrackId: String? = null
    @Volatile var latestArtwork: String? = null

    // If > 0, treat tracks shorter than this (seconds) as ads. Set 0 to disable.
    @Volatile var adDurationCutoffSeconds: Int = 0
}
