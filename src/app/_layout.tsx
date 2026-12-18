import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, Text, View } from 'react-native';
import { StoreProvider, useStore } from '@/state/store';
import { Button, C, S } from '@/features/ui';

function Navigation() {
  const { account, ready, storageError, retry } = useStore();
  if (!ready) return <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: C.bg, padding: 24, gap: 16 }}>
    {storageError ? <><Text style={S.error}>{storageError}</Text><Button label="Retry" onPress={retry} /></> : <ActivityIndicator color={C.primary} />}
  </View>;
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg } }}>
    <Stack.Protected guard={!account}><Stack.Screen name="login" /></Stack.Protected>
    <Stack.Protected guard={!!account}><Stack.Screen name="(main)" /></Stack.Protected>
  </Stack>;
}
export default function RootLayout() {
  return <StoreProvider><StatusBar style="dark" /><Navigation /></StoreProvider>;
}
