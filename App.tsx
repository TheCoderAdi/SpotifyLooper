import {
  View,
  Text,
  Switch,
  Pressable,
  StyleSheet,
  NativeEventEmitter,
  AppState,
  Vibration,
} from 'react-native';
import { useEffect, useState } from 'react';
import SpotifyLooper from './NativeSpotifyLooper';
import AsyncStorage from '@react-native-async-storage/async-storage';
import MiniPlayer from './src/components/MiniPlayer';
import PlayerScreen from './src/screens/PlayerScreen';

// Create the native event emitter with the native module so events emitted
// from Android reach JS. Passing the module instance avoids missing events
// on Android which happens when using the empty constructor.
const emitter = new NativeEventEmitter(SpotifyLooper as any);

export default function App() {
  const [enabled, setEnabled] = useState(false);
  const [seconds, setSeconds] = useState(5);

  const [song, setSong] = useState('');
  const [artist, setArtist] = useState('');
  const [remaining, setRemaining] = useState<number | null>(null);
  const [isAd, setIsAd] = useState(false);
  const [recentQueue, setRecentQueue] = useState<
    { id: string; title: string; artist?: string }[]
  >([]);

  const [hasNotificationAccess, setHasNotificationAccess] = useState(false);
  const [playerVisible, setPlayerVisible] = useState(false);
  const [loopPulseKey, setLoopPulseKey] = useState<number | null>(null);
  const [adCutoff, setAdCutoff] = useState<number>(0);
  const [albumArt, setAlbumArt] = useState<string | null>(null);

  /* 🔔 Listen for native events (song updates) */
  useEffect(() => {
    const sub = emitter.addListener('spotifyUpdate', e => {
      if (!e) return;
      const trackId = e.trackId ?? null;
      const title = e.song ?? '';
      const artistName = e.artist ?? '';
      const artwork = e.artwork ?? null;

      const ad = !!e.isAd;
      setIsAd(ad);

      if (!ad) {
        setSong(title);
        setArtist(artistName);
        setRemaining(typeof e.remaining === 'number' ? e.remaining : null);

        // Maintain a small recent queue in JS so users can select tracks
        if (trackId) {
          setRecentQueue(q => {
            const exists = q.findIndex(i => i.id === trackId) !== -1;
            if (exists) return q;
            const next = [{ id: trackId, title, artist: artistName }, ...q];
            return next.slice(0, 20);
          });
        }
      } else {
        // Clear/neutralize playback info during ads
        setSong('');
        setArtist('');
        setRemaining(null);
      }
    });

    // listen for loop trigger to provide haptic feedback
    const loopSub = emitter.addListener('spotifyLoopTriggered', () => {
      try {
        Vibration.vibrate(10);
      } catch (e) {
        console.warn('Vibration failed', e);
      }

      // trigger a short visual pulse in the UI components
      setLoopPulseKey(k => (k == null ? 1 : k + 1));
      // clear after a short time (not strictly necessary because key increments)
      setTimeout(() => setLoopPulseKey(null), 800);
    });

    return () => {
      sub.remove();
      loopSub.remove();
    };
  }, []);

  /* 🔐 Check notification access on launch */
  useEffect(() => {
    SpotifyLooper.isNotificationAccessGranted()
      .then(setHasNotificationAccess)
      .catch(() => setHasNotificationAccess(false));
  }, []);

  /* 🔄 Re-check permission when app returns from background */
  useEffect(() => {
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active') {
        SpotifyLooper.isNotificationAccessGranted()
          .then(setHasNotificationAccess)
          .catch(() => setHasNotificationAccess(false));
      }
    });
    return () => sub.remove();
  }, []);

  /* 🔁 Load persisted adCutoff on startup */
  useEffect(() => {
    AsyncStorage.getItem('adCutoff')
      .then((v: string | null) => {
        if (v != null) {
          const num = parseInt(v, 10) || 0;
          setAdCutoff(num);
          try {
            SpotifyLooper.setAdDurationCutoff(num);
          } catch (e) {
            console.warn('Failed to set native ad cutoff on load', e);
          }
        }
      })
      .catch(() => {});
  }, []);

  /* Persist adCutoff whenever it changes */
  useEffect(() => {
    AsyncStorage.setItem('adCutoff', String(adCutoff)).catch(() => {});
  }, [adCutoff]);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Spotify Smart Loop</Text>

      {/* 🎵 Current Song */}
      {isAd ? (
        <Text style={styles.timer}>Advertisement playing — looping paused</Text>
      ) : (
        <>
          {!!song && <Text style={styles.song}>{song}</Text>}
          {!!artist && <Text style={styles.artist}>{artist}</Text>}

          {remaining !== null && (
            <Text style={styles.timer}>Looping in {remaining}s</Text>
          )}
        </>
      )}

      {/* 🔔 Notification Permission */}
      {!hasNotificationAccess && (
        <Pressable
          style={styles.permissionBtn}
          onPress={() => SpotifyLooper.openNotificationAccessSettings()}
        >
          <Text style={styles.permissionText}>
            🔔 Allow Notification Access
          </Text>
        </Pressable>
      )}

      {/* 🔁 Enable Loop */}
      <View style={styles.card}>
        <Text style={styles.label}>Enable Loop</Text>
        <Switch
          value={enabled}
          disabled={!hasNotificationAccess || isAd}
          onValueChange={v => {
            setEnabled(v);

            if (
              !SpotifyLooper ||
              typeof SpotifyLooper.setEnabled !== 'function'
            ) {
              console.error('SpotifyLooper native module not available');
              return;
            }

            try {
              SpotifyLooper.setEnabled(v);
            } catch (e) {
              console.error('Failed to call setEnabled', e);
            }
          }}
        />
      </View>

      {/* ⏱ Loop Seconds */}
      <View style={styles.row}>
        {[5, 10, 15].map(s => (
          <Pressable
            key={s}
            style={[styles.btn, seconds === s && styles.active]}
            onPress={() => {
              setSeconds(s);
              SpotifyLooper.setLoopSeconds(s);
            }}
          >
            <Text style={styles.btnText}>{s}s</Text>
          </Pressable>
        ))}
      </View>

      <Text style={styles.note}>
        Enable notification access to allow looping
      </Text>

      {/* Ad detection configuration (JS-level toggle) */}
      <View style={styles.adRow}>
        {[0, 15, 30, 45].map(s => (
          <Pressable
            key={s}
            style={[styles.btn, adCutoff === s && styles.active]}
            onPress={() => {
              setAdCutoff(s);
              try {
                SpotifyLooper.setAdDurationCutoff(s);
              } catch (e) {
                console.warn('Failed to set ad cutoff', e);
              }
            }}
          >
            <Text style={styles.btnText}>{s === 0 ? 'Off' : `${s}s`}</Text>
          </Pressable>
        ))}
      </View>

      {/* Mini player anchored at the bottom — opens full player on tap */}
      <MiniPlayer
        song={song}
        artist={artist}
        isAd={isAd}
        albumArt={albumArt}
        enabled={enabled}
        onOpen={() => setPlayerVisible(true)}
        loopPulseKey={loopPulseKey}
      />

      <PlayerScreen
        visible={playerVisible}
        onClose={() => setPlayerVisible(false)}
        song={song}
        artist={artist}
        remaining={remaining}
        isAd={isAd}
        enabled={enabled}
        loopPulseKey={loopPulseKey}
        queue={recentQueue}
        albumArt={albumArt}
        onSelectQueueItem={item => {
          try {
            SpotifyLooper.selectCurrentSong(item.id);
          } catch (e) {
            console.warn('Failed to select current song', e);
          }
          setPlayerVisible(false);
        }}
      />
    </View>
  );
}

/* 🎨 STYLES */
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121212',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },

  title: {
    color: '#1DB954',
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 16,
  },

  song: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 6,
  },

  artist: {
    color: '#B3B3B3',
    fontSize: 14,
    marginBottom: 10,
  },

  timer: {
    color: '#1DB954',
    fontSize: 14,
    marginBottom: 18,
  },

  permissionBtn: {
    backgroundColor: '#1DB954',
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 14,
    width: '100%',
    alignItems: 'center',
    marginBottom: 14,
  },

  permissionText: {
    color: '#000',
    fontSize: 15,
    fontWeight: '700',
  },

  card: {
    backgroundColor: '#1E1E1E',
    paddingVertical: 18,
    paddingHorizontal: 20,
    borderRadius: 16,
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 14,
  },

  label: {
    color: '#FFFFFF',
    fontSize: 16,
  },

  row: {
    flexDirection: 'row',
    marginTop: 20,
    gap: 12,
  },

  btn: {
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 20,
    backgroundColor: '#2A2A2A',
  },

  active: {
    backgroundColor: '#1DB954',
  },

  adRow: { flexDirection: 'row', marginTop: 12, gap: 8 },

  btnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },

  note: {
    color: '#777',
    fontSize: 12,
    marginTop: 22,
    textAlign: 'center',
  },
});
