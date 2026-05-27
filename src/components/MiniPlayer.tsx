import React, { useEffect, useRef } from 'react';
import { View, Pressable, StyleSheet, Animated, Easing } from 'react-native';
import TrackInfo from './TrackInfo';
import PlaybackControls from './PlaybackControls';
import SpotifyLooper from '../../NativeSpotifyLooper';

type Props = {
  song?: string;
  artist?: string;
  // remaining is intentionally omitted here; App passes it to PlayerScreen/ProgressBar
  isAd?: boolean;
  albumArt?: string | null;
  enabled?: boolean;
  onOpen?: () => void;
  loopPulseKey?: number | null;
};

const MiniPlayer: React.FC<Props> = ({
  song,
  artist,
  albumArt,
  isAd,
  enabled,
  onOpen,
  loopPulseKey,
}) => {
  const scale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (typeof loopPulseKey !== 'number') return;

    Animated.sequence([
      Animated.timing(scale, {
        toValue: 1.06,
        duration: 110,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
      Animated.timing(scale, {
        toValue: 1,
        duration: 140,
        easing: Easing.in(Easing.ease),
        useNativeDriver: true,
      }),
    ]).start();
  }, [loopPulseKey, scale]);

  return (
    <Pressable onPress={onOpen}>
      <Animated.View
        style={[
          styles.container,
          { transform: [{ scale }] },
          isAd ? styles.ad : null,
        ]}
      >
        <TrackInfo
          song={song}
          artist={artist}
          isAd={isAd}
          albumArt={albumArt}
        />

        <View style={styles.controls}>
          <PlaybackControls
            isPlaying={false}
            loopActive={!!enabled}
            onPlayPause={() => SpotifyLooper.playPauseToggle()}
            onNext={() => SpotifyLooper.skipToNext()}
            onPrev={() => SpotifyLooper.skipToPrevious()}
          />
        </View>
      </Animated.View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#121212',
    padding: 12,
    borderTopWidth: 1,
    borderTopColor: '#222',
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  controls: { marginLeft: 12 },
  ad: { opacity: 0.6 },
});

export default MiniPlayer;
