// Eldivenle basılabilecek büyük dokunma alanları (min. 52 pt) ve güneşte okunur yüksek kontrast.
import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
  type ScrollViewProps,
} from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import { useTheme } from '../state/AppContext';
import { F } from '../theme/fonts';

export const TOUCH = 52;

export function Screen({
  children,
  scroll = true,
  edges = ['top'],
  style,
  contentStyle,
  refreshControl,
}: {
  children: React.ReactNode;
  scroll?: boolean;
  edges?: Edge[];
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  refreshControl?: ScrollViewProps['refreshControl'];
}) {
  const { c } = useTheme();
  return (
    <SafeAreaView edges={edges} style={[{ flex: 1, backgroundColor: c.bg }, style]}>
      {scroll ? (
        <ScrollView contentContainerStyle={[{ padding: 16, paddingBottom: 40, gap: 14 }, contentStyle]} refreshControl={refreshControl} keyboardShouldPersistTaps="handled">
          {children}
        </ScrollView>
      ) : (
        <View style={[{ flex: 1 }, contentStyle]}>{children}</View>
      )}
    </SafeAreaView>
  );
}

export function H1({ children, style }: { children: React.ReactNode; style?: StyleProp<TextStyle> }) {
  const { c } = useTheme();
  return <Text style={[{ fontSize: 40, lineHeight: 42, fontFamily: F.display, color: c.text, letterSpacing: -0.3 }, style]}>{children}</Text>;
}

export function H2({ children, style }: { children: React.ReactNode; style?: StyleProp<TextStyle> }) {
  const { c } = useTheme();
  return <Text style={[{ fontSize: 26, lineHeight: 30, fontFamily: F.title, color: c.text, marginTop: 6 }, style]}>{children}</Text>;
}

export function T({ children, muted, bold, size = 16, style, numberOfLines }: { children: React.ReactNode; muted?: boolean; bold?: boolean; size?: number; style?: StyleProp<TextStyle>; numberOfLines?: number }) {
  const { c } = useTheme();
  return (
    <Text numberOfLines={numberOfLines} style={[{ fontSize: size, lineHeight: Math.round(size * 1.38), color: muted ? c.textMuted : c.text, fontFamily: bold ? F.bodyBold : F.body }, style]}>
      {children}
    </Text>
  );
}

export function Card({ children, style, onPress, accessibilityLabel }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void; accessibilityLabel?: string }) {
  const { c } = useTheme();
  const st = [{ backgroundColor: c.surface, borderRadius: 10, padding: 16, borderWidth: 1, borderColor: c.border, gap: 8 }, style];
  if (onPress)
    return (
      <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel} onPress={onPress} style={({ pressed }) => [st, pressed && { opacity: 0.8 }]}>
        {children}
      </Pressable>
    );
  return <View style={st}>{children}</View>;
}

type BtnVariant = 'primary' | 'secondary' | 'danger' | 'success' | 'ghost';

export function Button({
  title,
  onPress,
  variant = 'primary',
  icon,
  disabled,
  loading,
  style,
  small,
  accessibilityLabel,
}: {
  title: string;
  onPress?: () => void;
  variant?: BtnVariant;
  icon?: string;
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
  small?: boolean;
  accessibilityLabel?: string;
}) {
  const { c } = useTheme();
  const bg = { primary: c.primary, secondary: c.surfaceAlt, danger: c.danger, success: c.success, ghost: 'transparent' }[variant];
  const fg = variant === 'secondary' || variant === 'ghost' ? c.text : variant === 'primary' ? c.primaryText : '#fff';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [
        {
          minHeight: small ? 44 : TOUCH + 4,
          paddingHorizontal: small ? 14 : 20,
          borderRadius: 10,
          backgroundColor: bg,
          alignItems: 'center',
          justifyContent: 'center',
          flexDirection: 'row',
          gap: 8,
          borderWidth: variant === 'secondary' || variant === 'ghost' ? 1.5 : 0,
          borderColor: c.border,
          opacity: disabled ? 0.45 : pressed ? 0.8 : 1,
        },
        style,
      ]}
    >
      {loading ? <ActivityIndicator color={fg} /> : icon ? <Text style={{ fontSize: small ? 18 : 22 }}>{icon}</Text> : null}
      <Text style={{ color: fg, fontSize: small ? 18 : 22, fontFamily: F.title, letterSpacing: 0.2 }}>{title}</Text>
    </Pressable>
  );
}

export function Chip({ label, active, onPress, color, icon }: { label: string; active?: boolean; onPress?: () => void; color?: string; icon?: string }) {
  const { c } = useTheme();
  const col = color ?? c.primary;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!active }}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 44,
        paddingHorizontal: 14,
        borderRadius: 8,
        borderWidth: 1.5,
        borderColor: active ? col : c.border,
        backgroundColor: active ? col : c.surface,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        opacity: pressed ? 0.8 : 1,
      })}
    >
      {icon ? <Text style={{ fontSize: 16 }}>{icon}</Text> : null}
      <Text style={{ color: active ? (color ? '#fff' : c.primaryText) : c.text, fontFamily: F.title, fontSize: 18 }}>{label}</Text>
    </Pressable>
  );
}

export function ChipRow({ children }: { children: React.ReactNode }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 2 }}>
      {children}
    </ScrollView>
  );
}

export function Row({ children, style, gap = 10 }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; gap?: number }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap }, style]}>{children}</View>;
}

export function Stat({ label, value, unit, icon, style }: { label: string; value: string | number; unit?: string; icon?: string; style?: StyleProp<ViewStyle> }) {
  const { c } = useTheme();
  return (
    <View style={[{ flex: 1, minWidth: 140, backgroundColor: c.surface, borderRadius: 10, padding: 14, borderWidth: 1, borderColor: c.border }, style]}>
      <Text style={{ color: c.textMuted, fontSize: 15, fontFamily: F.bodyBold }}>
        {icon ? icon + ' ' : ''}
        {label}
      </Text>
      <Text style={{ color: c.text, fontSize: 40, lineHeight: 44, fontFamily: F.display, marginTop: 2 }}>
        {value}
        {unit ? <Text style={{ fontSize: 18, fontFamily: F.label, color: c.textMuted }}> {unit}</Text> : null}
      </Text>
    </View>
  );
}

export function StatusPill({ state, label }: { state: 'open' | 'closing_soon' | 'closed'; label?: string }) {
  const { c } = useTheme();
  const bg = state === 'open' ? c.success : state === 'closing_soon' ? c.warning : c.danger;
  const text = label ?? (state === 'open' ? 'Açık' : state === 'closing_soon' ? 'Yakında kapanıyor' : 'Kapalı');
  return (
    <View style={{ backgroundColor: bg, borderRadius: 6, paddingHorizontal: 9, paddingVertical: 3, alignSelf: 'flex-start' }}>
      <Text style={{ color: '#fff', fontFamily: F.title, fontSize: 16 }}>{text}</Text>
    </View>
  );
}

export function Divider() {
  const { c } = useTheme();
  return <View style={{ height: StyleSheet.hairlineWidth * 2, backgroundColor: c.border, marginVertical: 4 }} />;
}

export function EmptyState({ icon, title, text }: { icon: string; title: string; text?: string }) {
  return (
    <View style={{ alignItems: 'center', padding: 24, gap: 6 }}>
      <Text style={{ fontSize: 44 }}>{icon}</Text>
      <T bold size={18}>{title}</T>
      {text ? <T muted style={{ textAlign: 'center' }}>{text}</T> : null}
    </View>
  );
}

export function Toggle({ label, value, onChange, description }: { label: string; value: boolean; onChange: (v: boolean) => void; description?: string }) {
  const { c } = useTheme();
  return (
    <Pressable accessibilityRole="switch" accessibilityState={{ checked: value }} onPress={() => onChange(!value)} style={{ flexDirection: 'row', alignItems: 'center', minHeight: TOUCH, gap: 12 }}>
      <View style={{ flex: 1 }}>
        <T bold>{label}</T>
        {description ? <T muted size={14}>{description}</T> : null}
      </View>
      <View style={{ width: 60, height: 34, borderRadius: 17, backgroundColor: value ? c.success : c.closed, padding: 3, alignItems: value ? 'flex-end' : 'flex-start' }}>
        <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: '#fff' }} />
      </View>
    </Pressable>
  );
}

export function Segmented<T extends string>({ options, value, onChange }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  const { c } = useTheme();
  return (
    <View style={{ flexDirection: 'row', backgroundColor: c.surfaceAlt, borderRadius: 10, padding: 4, gap: 4 }}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(o.value)}
            style={{ flex: 1, minHeight: 46, borderRadius: 7, alignItems: 'center', justifyContent: 'center', backgroundColor: active ? c.primary : 'transparent' }}
          >
            <Text style={{ fontFamily: F.title, fontSize: 18, color: active ? c.primaryText : c.text }}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
