import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  Modal,
  Pressable,
  StyleSheet,
  Animated,
  Easing,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import TrackInfo from '../components/TrackInfo';
import PlaybackControls from '../components/PlaybackControls';
import ProgressBar from '../components/ProgressBar';
import QueueModal from '../components/QueueModal';
import SpotifyLooper from '../../NativeSpotifyLooper';

type Props = {
  visible: boolean;
  onClose: () => void;
  song?: string;
  artist?: string;
  remaining?: number | null;
  isAd?: boolean;
  enabled?: boolean;
  loopPulseKey?: number | null;
  queue?: { id: string; title: string }[];
  onSelectQueueItem?: (item: { id: string; title: string }) => void;
  albumArt?: string | null;
};

const PlayerScreen: React.FC<Props> = ({
  visible,
  onClose,
  song,
  artist,
  remaining,
  isAd,
  enabled,
  loopPulseKey,
  queue,
  onSelectQueueItem,
  albumArt,
}) => {
  const [queueVisible, setQueueVisible] = useState(false);
  const scale = useRef(new Animated.Value(1)).current;
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState(false);
  const [crossfade, setCrossfade] = useState(false);
  const [sleepTimerMinutes, setSleepTimerMinutes] = useState<number | null>(
    null,
  );
  const sleepTimerRef = useRef<number | null>(null);
  const [sleepRemainingSec, setSleepRemainingSec] = useState<number | null>(
    null,
  );

  useEffect(() => {
    let interval: number | null = null;
    if (sleepRemainingSec != null) {
      interval = setInterval(() => {
        setSleepRemainingSec(s => (s != null && s > 0 ? s - 1 : null));
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [sleepRemainingSec]);

  const startSleepTimer = (minutes: number) => {
    if (sleepTimerRef.current) {
      clearTimeout(sleepTimerRef.current);
    }
    setSleepTimerMinutes(minutes);
    setSleepRemainingSec(minutes * 60);
    const endTs = Date.now() + minutes * 60 * 1000;
    // persist end timestamp so timer can survive app process restarts
    try {
      AsyncStorage.setItem('sleepEnd', endTs.toString());
    } catch {
      // ignore
    }

    sleepTimerRef.current = setTimeout(() => {
      // disable looping when timer completes
      try {
        // call into native module via global SpotifyLooper import
        const SpotifyLooper = require('../../NativeSpotifyLooper').default;
        SpotifyLooper.setEnabled(false);
      } catch {
        // ignore
      }
      setSleepRemainingSec(null);
      setSleepTimerMinutes(null);
    }, minutes * 60 * 1000) as unknown as number;
  };

  const cancelSleepTimer = () => {
    if (sleepTimerRef.current) {
      clearTimeout(sleepTimerRef.current);
      sleepTimerRef.current = null;
    }
    setSleepTimerMinutes(null);
    setSleepRemainingSec(null);
    try {
      AsyncStorage.removeItem('sleepEnd');
    } catch {
      // ignore
    }
  };

  /* Restore persisted sleep timer if present */
  useEffect(() => {
    AsyncStorage.getItem('sleepEnd')
      .then((v: string | null) => {
        if (!v) return;
        const endTs = parseInt(v, 10);
        if (isNaN(endTs)) return;
        const msLeft = endTs - Date.now();
        if (msLeft > 0) {
          setSleepTimerMinutes(Math.ceil(msLeft / 60000));
          setSleepRemainingSec(Math.ceil(msLeft / 1000));
          sleepTimerRef.current = setTimeout(() => {
            try {
              SpotifyLooper.setEnabled(false);
            } catch {
              // ignore
            }
            setSleepRemainingSec(null);
            setSleepTimerMinutes(null);
            AsyncStorage.removeItem('sleepEnd').catch(() => {});
          }, msLeft) as unknown as number;
        } else {
          AsyncStorage.removeItem('sleepEnd').catch(() => {});
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (typeof loopPulseKey !== 'number') return;

    Animated.sequence([
      Animated.timing(scale, {
        toValue: 1.04,
        duration: 120,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
      Animated.timing(scale, {
        toValue: 1,
        duration: 160,
        easing: Easing.in(Easing.ease),
        useNativeDriver: true,
      }),
    ]).start();
  }, [loopPulseKey, scale]);

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={styles.container}>
        <Pressable onPress={onClose} style={styles.close}>
          <Text style={styles.closeText}>Close</Text>
        </Pressable>

        <Animated.View style={{ transform: [{ scale }] }}>
          <TrackInfo
            song={song}
            artist={artist}
            isAd={isAd}
            albumArt={albumArt}
          />
        </Animated.View>

        <ProgressBar remaining={remaining} total={Math.max(30, 10)} />

        <PlaybackControls
          isPlaying={false}
          loopActive={!!enabled}
          onPlayPause={() => SpotifyLooper.playPauseToggle()}
          onNext={() => SpotifyLooper.skipToNext()}
          onPrev={() => SpotifyLooper.skipToPrevious()}
        />

        <View style={styles.controlsRow}>
          <Pressable
            style={styles.smallBtn}
            onPress={() => setQueueVisible(true)}
          >
            <Text style={styles.queueText}>View Queue</Text>
          </Pressable>

          <Pressable
            style={[styles.smallBtn, repeat ? styles.activeBtn : null]}
            onPress={() => setRepeat(r => !r)}
          >
            <Text style={styles.queueText}>
              {repeat ? 'Repeat On' : 'Repeat'}
            </Text>
          </Pressable>

          <Pressable
            style={[styles.smallBtn, shuffle ? styles.activeBtn : null]}
            onPress={() => setShuffle(s => !s)}
          >
            <Text style={styles.queueText}>
              {shuffle ? 'Shuffle On' : 'Shuffle'}
            </Text>
          </Pressable>

          <Pressable
            style={styles.smallBtn}
            onPress={() => {
              try {
                const SpotifyLooper =
                  require('../../NativeSpotifyLooper').default;
                SpotifyLooper.clearSelectedSong();
              } catch {
                // ignore
              }
            }}
          >
            <Text style={styles.queueText}>Clear Selection</Text>
          </Pressable>
        </View>

        <View style={styles.sleepRow}>
          <Pressable
            style={styles.smallBtn}
            onPress={() => startSleepTimer(15)}
          >
            <Text style={styles.queueText}>Sleep 15m</Text>
          </Pressable>
          <Pressable
            style={styles.smallBtn}
            onPress={() => startSleepTimer(30)}
          >
            <Text style={styles.queueText}>Sleep 30m</Text>
          </Pressable>
          <Pressable
            style={styles.smallBtn}
            onPress={() => startSleepTimer(60)}
          >
            <Text style={styles.queueText}>Sleep 60m</Text>
          </Pressable>
          <Pressable
            style={[styles.smallBtn, crossfade ? styles.activeBtn : null]}
            onPress={() => setCrossfade(c => !c)}
          >
            <Text style={styles.queueText}>
              {crossfade ? 'Crossfade On' : 'Crossfade'}
            </Text>
          </Pressable>

          {sleepRemainingSec != null && (
            <Text style={styles.sleepText}>
              {Math.ceil(sleepRemainingSec / 60)}m left
            </Text>
          )}

          {sleepTimerMinutes != null && (
            <Pressable style={styles.cancelBtn} onPress={cancelSleepTimer}>
              <Text style={styles.queueText}>Cancel</Text>
            </Pressable>
          )}
        </View>

        <QueueModal
          visible={queueVisible}
          onClose={() => setQueueVisible(false)}
          items={queue}
          onSelect={item => {
            setQueueVisible(false);
            onSelectQueueItem && onSelectQueueItem(item);
          }}
        />
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121212',
    padding: 20,
  },
  close: { alignSelf: 'flex-end', marginBottom: 12 },
  queueBtn: {
    marginTop: 18,
    backgroundColor: '#1DB954',
    padding: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  controlsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
    alignItems: 'center',
  },
  smallBtn: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: '#2A2A2A',
    borderRadius: 8,
  },
  activeBtn: { backgroundColor: '#1DB954' },
  sleepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
  },
  sleepText: { color: '#b3b3b3', marginLeft: 8 },
  cancelBtn: { marginLeft: 8, padding: 6 },
  closeText: { color: '#fff' },
  queueText: { color: '#fff' },
});

export default PlayerScreen;
