import React from 'react';
import { FlatList, Modal, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../state/AppContext';
import { Button, T, TOUCH } from './ui';
import { RESORTS } from '../data/resorts';

export interface SelectItem {
  key: string;
  label: string;
  sub?: string;
  icon?: string;
}

export function SelectModal({ visible, title, items, onSelect, onClose }: { visible: boolean; title: string; items: SelectItem[]; onSelect: (key: string) => void; onClose: () => void }) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' }}>
        <View style={{ backgroundColor: c.bg, borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: '80%', paddingBottom: insets.bottom + 12 }}>
          <View style={{ padding: 16, borderBottomWidth: 1, borderBottomColor: c.border }}>
            <T bold size={20}>{title}</T>
          </View>
          <FlatList
            data={items}
            keyExtractor={(i) => i.key}
            renderItem={({ item }) => (
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  onSelect(item.key);
                  onClose();
                }}
                style={({ pressed }) => ({ minHeight: TOUCH + 8, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: pressed ? c.surfaceAlt : 'transparent', borderBottomWidth: 1, borderBottomColor: c.border })}
              >
                {item.icon ? <T size={24}>{item.icon}</T> : null}
                <View style={{ flex: 1 }}>
                  <T bold size={17}>{item.label}</T>
                  {item.sub ? <T muted size={14}>{item.sub}</T> : null}
                </View>
              </Pressable>
            )}
          />
          <View style={{ paddingHorizontal: 16, paddingTop: 12 }}>
            <Button variant="secondary" title="Kapat" onPress={onClose} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

export function ResortPickerModal({ visible, onClose, onSelect, favoriteId }: { visible: boolean; onClose: () => void; onSelect: (id: string) => void; favoriteId?: string }) {
  return (
    <SelectModal
      visible={visible}
      title="Kayak merkezi seç"
      onClose={onClose}
      onSelect={onSelect}
      items={RESORTS.map((r) => ({ key: r.id, label: r.name + (r.id === favoriteId ? ' ⭐' : ''), sub: `${r.city} · ${r.baseAlt}–${r.summitAlt} m`, icon: '🏔️' }))}
    />
  );
}
