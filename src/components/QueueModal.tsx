import React from 'react';
import {
  Modal,
  View,
  Text,
  Pressable,
  StyleSheet,
  FlatList,
} from 'react-native';

type QueueItem = { id: string; title: string };

type Props = {
  visible: boolean;
  onClose: () => void;
  items?: QueueItem[];
  onSelect?: (item: QueueItem) => void;
};

const QueueModal: React.FC<Props> = ({
  visible,
  onClose,
  items = [],
  onSelect,
}) => {
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={styles.container}>
        <Text style={styles.title}>Up Next</Text>

        <FlatList
          data={items}
          keyExtractor={it => it.id}
          renderItem={({ item }) => (
            <Pressable
              onPress={() => onSelect && onSelect(item)}
              style={styles.row}
            >
              <Text style={styles.item}>{item.title}</Text>
            </Pressable>
          )}
        />

        <Pressable style={styles.close} onPress={onClose}>
          <Text style={styles.closeText}>Close</Text>
        </Pressable>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#121212', padding: 20 },
  title: { color: '#fff', fontSize: 20, fontWeight: '700', marginBottom: 12 },
  row: { paddingVertical: 12, borderBottomColor: '#222', borderBottomWidth: 1 },
  item: { color: '#fff' },
  close: {
    backgroundColor: '#1DB954',
    padding: 12,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 12,
  },
  closeText: { color: '#fff' },
});

export default QueueModal;
