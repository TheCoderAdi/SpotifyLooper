import React from 'react';
import { View, Pressable, Text, StyleSheet } from 'react-native';

type Props = {
  onPlayPause?: () => void;
  onNext?: () => void;
  onPrev?: () => void;
  isPlaying?: boolean;
  loopActive?: boolean;
};

const PlaybackControls: React.FC<Props> = ({
  onPlayPause,
  onNext,
  onPrev,
  isPlaying,
  loopActive,
}) => {
  return (
    <View style={styles.row}>
      <Pressable onPress={onPrev} style={styles.btn}>
        <Text style={styles.white}>{'⏮'}</Text>
      </Pressable>

      <Pressable onPress={onPlayPause} style={[styles.playBtn, styles.btn]}>
        <Text style={styles.white}>{isPlaying ? '⏸' : '▶️'}</Text>
      </Pressable>

      <Pressable onPress={onNext} style={styles.btn}>
        <Text style={styles.white}>{'⏭'}</Text>
      </Pressable>

      <View style={styles.loop}>
        <Text style={[styles.loopIcon, loopActive ? styles.loopActive : null]}>
          🔁
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  btn: {
    padding: 8,
  },
  playBtn: {
    backgroundColor: '#1DB954',
    borderRadius: 30,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  white: { color: '#fff', fontSize: 18 },
  loop: { marginLeft: 8 },
  loopIcon: { color: '#777' },
  loopActive: { color: '#1DB954' },
});

export default PlaybackControls;
