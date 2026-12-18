import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps, ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View, type TextInputProps, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useStore } from '@/state/store';

export const C = {
  bg: '#F2F6FC',
  card: '#FFFFFF',
  ink: '#112B52',
  muted: '#526680',
  primary: '#0068D8',
  pale: '#E4F0FF',
  border: '#D8E4F4',
  navy: '#002878',
  onNavyMuted: '#D5E6FF',
  red: '#BA433D',
  amber: '#A96616',
  success: '#087D54',
  successPale: '#E2F4EA',
};
export type IconName = ComponentProps<typeof Ionicons>['name'];
export function Icon({ name, size = 22, color = C.primary }: { name: IconName; size?: number; color?: string }) {
  return <Ionicons accessible={false} name={name} size={size} color={color} />;
}
export const S = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  title: { fontSize: 28, fontWeight: '800', color: C.ink, letterSpacing: -0.8 },
  heading: { fontSize: 17, fontWeight: '700', color: C.ink },
  body: { fontSize: 14, color: C.ink, lineHeight: 21 },
  muted: { fontSize: 13, color: C.muted, lineHeight: 20 },
  card: { backgroundColor: C.card, borderRadius: 18, borderWidth: 1, borderColor: C.border, padding: 16, gap: 12 },
  input: { borderWidth: 1, borderColor: C.border, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, color: C.ink, backgroundColor: '#FFFFFF', fontSize: 16 },
  label: { fontSize: 13, fontWeight: '600', color: C.ink },
  error: { color: C.red, fontSize: 14, lineHeight: 20 },
});
export function Page({ title, subtitle, right, children }: { title: string; subtitle?: string; right?: ReactNode; children: ReactNode }) {
  const { storageError, retry } = useStore();
  return <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }} edges={['top', 'left', 'right']}>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20, gap: 17, paddingBottom: 32, width: '100%', maxWidth: 700, alignSelf: 'center' }}>
      <View style={S.between}><View style={{ flex: 1 }}><Text style={S.title}>{title}</Text>{subtitle && <Text style={S.muted}>{subtitle}</Text>}</View>{right}</View>
      {!!storageError && <Card><Text style={S.error}>{storageError}</Text><Button label="Retry" onPress={retry} /></Card>}
      {children}
    </ScrollView>
  </SafeAreaView>;
}
export function Card({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return <View style={[S.card, style]}>{children}</View>;
}
export function Button({ label, onPress, icon, variant = 'primary', disabled = false }: { label: string; onPress: () => void; icon?: IconName; variant?: 'primary' | 'secondary' | 'danger'; disabled?: boolean }) {
  const color = variant === 'primary' ? '#FFFFFF' : variant === 'danger' ? C.red : C.primary;
  return <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={disabled} onPress={onPress} style={({ pressed }) => ({ backgroundColor: variant === 'primary' ? C.primary : variant === 'danger' ? '#FCEBE9' : C.pale, opacity: disabled ? 0.45 : pressed ? 0.75 : 1, paddingVertical: 13, paddingHorizontal: 14, borderRadius: 12, minHeight: 46, justifyContent: 'center', alignItems: 'center', flexDirection: 'row', gap: 8 })}>
    {icon && <Icon name={icon} color={color} size={18} />}<Text style={{ color, fontWeight: '700', fontSize: 14, textAlign: 'center' }}>{label}</Text>
  </Pressable>;
}
export function DetailsToggle({ expanded, onPress }: { expanded: boolean; onPress: () => void }) {
  const label = expanded ? 'Hide details' : 'View details';
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ expanded }}
    onPress={onPress} style={({ pressed }) => ({
      flex: 1, minHeight: 46, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
      backgroundColor: C.pale, borderRadius: 12, gap: 6, opacity: pressed ? 0.7 : 1,
    })}>
    <Text style={{ color: C.primary, fontSize: 14, fontWeight: '700' }}>{label}</Text>
    <Icon name={expanded ? 'chevron-up' : 'chevron-down'} size={16} />
  </Pressable>;
}
export function Field({ label, ...props }: TextInputProps & { label: string }) {
  return <View style={{ gap: 6 }}><Text style={S.label}>{label}</Text><TextInput {...props} accessibilityLabel={label} placeholderTextColor="#71849C" style={[S.input, props.multiline && { minHeight: 90, textAlignVertical: 'top' }]} /></View>;
}
export function Pill({ label, tone = 'green' }: { label: string; tone?: 'green' | 'red' | 'amber' | 'gray' }) {
  const colors = { green: [C.successPale, C.success], red: ['#FCEBE9', C.red], amber: ['#FFF1DC', C.amber], gray: ['#E7EDF5', C.muted] }[tone];
  return <View style={{ backgroundColor: colors[0], paddingHorizontal: 10, paddingVertical: 5, borderRadius: 30, alignSelf: 'flex-start' }}><Text style={{ fontSize: 12, fontWeight: '700', color: colors[1] }}>{label}</Text></View>;
}
export function Choice({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected }} onPress={onPress} style={{ backgroundColor: selected ? C.primary : C.card, borderColor: selected ? C.primary : C.border, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 12 }}><Text style={{ color: selected ? '#fff' : C.muted, fontSize: 13, fontWeight: '600' }}>{label}</Text></Pressable>;
}
export function Empty({ icon, title, detail }: { icon: IconName; title: string; detail: string }) {
  return <Card style={{ alignItems: 'center', paddingVertical: 30 }}><Icon name={icon} size={34} /><Text style={S.heading}>{title}</Text><Text style={[S.muted, { textAlign: 'center' }]}>{detail}</Text></Card>;
}
export function LinkRow({ label, detail, icon, onPress }: { label: string; detail?: string; icon: IconName; onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [S.row, { opacity: pressed ? 0.6 : 1, paddingVertical: 9 }]}><View style={{ padding: 10, backgroundColor: C.pale, borderRadius: 12 }}><Icon name={icon} /></View><View style={{ flex: 1 }}><Text style={S.heading}>{label}</Text>{detail && <Text style={S.muted}>{detail}</Text>}</View><Icon name="chevron-forward" color={C.muted} size={18} /></Pressable>;
}
export function timeLabel(time: number) { return new Date(time).toLocaleString(); }
