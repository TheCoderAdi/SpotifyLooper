import React from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';

type Props = {
  song?: string;
  artist?: string;
  albumArt?: string | null;
  isAd?: boolean;
};

const TrackInfo: React.FC<Props> = ({ song, artist, albumArt, isAd }) => {
  return (
    <View style={styles.container}>
      {albumArt ? (
        <Image source={{ uri: albumArt }} style={styles.art} />
      ) : (
        <View style={styles.placeholder} />
      )}

      <View style={styles.meta}>
        <Text numberOfLines={1} style={styles.song}>
          {isAd ? 'Advertisement' : song ?? 'Unknown'}
        </Text>
        <Text numberOfLines={1} style={styles.artist}>
          {isAd ? '' : artist ?? ''}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flexDirection: 'row', alignItems: 'center' },
  art: { width: 56, height: 56, borderRadius: 6, marginRight: 12 },
  placeholder: {
    width: 56,
    height: 56,
    borderRadius: 6,
    backgroundColor: '#2A2A2A',
    marginRight: 12,
  },
  meta: { flex: 1 },
  song: { color: '#fff', fontSize: 16, fontWeight: '600' },
  artist: { color: '#b3b3b3', fontSize: 13, marginTop: 4 },
});

export default TrackInfo;
