import React from 'react';
import { View, StyleSheet } from 'react-native';

type Props = {
  remaining?: number | null;
  total?: number;
};

const ProgressBar: React.FC<Props> = ({ remaining, total = 30 }) => {
  const progress =
    typeof remaining === 'number' && total > 0
      ? Math.max(0, Math.min(1, 1 - remaining / total))
      : 0;

  return (
    <View style={styles.track}>
      <View style={[styles.fill, { width: `${progress * 100}%` }]} />
    </View>
  );
};

const styles = StyleSheet.create({
  track: {
    height: 4,
    backgroundColor: '#2A2A2A',
    width: '100%',
    borderRadius: 2,
    overflow: 'hidden',
    marginTop: 12,
  },
  fill: { height: '100%', backgroundColor: '#1DB954' },
});

export default ProgressBar;
