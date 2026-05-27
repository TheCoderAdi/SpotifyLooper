yarn start
yarn android
yarn ios

# SpotifyLooper

SpotifyLooper is a React Native app (Android-first) that watches the device's media playback (Spotify) and provides a "looping" helper: when enabled it seeks to a configured position near the end of the track to create a short loop for practice or listening.

This repo is a hybrid project: React Native UI + an Android native module and NotificationListenerService (Kotlin) that observes Spotify via MediaSession and emits events to JavaScript.

Key features

- Observe currently-playing track metadata (song, artist, remaining time, artwork) and emit to JS.
- Loop a selected track by seeking a short distance from the start when the remaining time hits a threshold.
- Detect advertisements and avoid looping ads (heuristic + configurable duration cutoff).
- Simple Spotify-like UI with a MiniPlayer and Player screen, queue modal, and playback controls wired to the native module.

Quickstart (Android)

1. Install dependencies:

```powershell
npm install
```

2. Start Metro (JS bundler):

```powershell
npx react-native start
```

3. In a separate terminal, build & run on Android:

```powershell
npx react-native run-android
```

If you run into Kotlin/Gradle compilation issues, try:

```powershell
cd android
.\gradlew.bat assembleDebug --stacktrace
```

Where to look in the code

- `android/app/src/main/java/com/spotifylooper/spotify/SpotifyNotificationListener.kt` — NotificationListenerService + MediaController tracking logic and emitters.
- `android/app/src/main/java/com/spotifylooper/spotify/SpotifyLooperModule.kt` — React Native native module bridge.
- `App.tsx` — top-level RN wiring to native events and components.
- `src/components/*` & `src/screens/*` — UI components (MiniPlayer, TrackInfo, PlayerScreen, etc.).

Tests

- Snapshot tests live under `__tests__/`. Run them with:

```powershell
npm test
```

Recent changes

- Added snapshot tests for `MiniPlayer`.
- Fixed a Kotlin compile ordering issue in `SpotifyNotificationListener.kt` (read duration before use).

Contributing

- This project is for personal/experimental use. If you want to contribute, open an issue or a pull request describing your change.

License

- MIT-style (see project root for license text if provided).
