package com.spotifylooper

import com.facebook.react.bridge.ReactApplicationContext

object ReactContextHolder {
    @Volatile
    var reactContext: ReactApplicationContext? = null
}
