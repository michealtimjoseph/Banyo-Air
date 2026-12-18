import { Button, C, Card, Field, S } from '@/features/ui';
import { useStore } from '@/state/store';
import { useState } from 'react';
import { Image } from 'expo-image';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function LoginScreen() {
  const { login } = useStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState('');
  function submit() { setError(login(email, password) ?? ''); }
  return <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', alignSelf: 'center', width: '100%', maxWidth: 480, padding: 24, gap: 24 }}>
        <View style={{ alignItems: 'center', gap: 9 }}>
          <Image source={require('@/assets/images/banyo-logo.png')} style={{ width: 116, height: 116 }} contentFit="contain" accessibilityLabel="BanyoAir logo" />
          <Text style={[S.title, { fontSize: 34 }]}>Banyo Air</Text>
          <Text style={S.muted}>Smart restroom ventilation</Text>
        </View>
        <Card>
          <Text style={S.title}>Welcome back</Text><Text style={S.muted}>Sign in to monitor your ventilation system.</Text>
          <Field label="Email address" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoCorrect={false} placeholder="you@example.com" />
          <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry={!visible} placeholder="Enter password" onSubmitEditing={submit} />
          <Button label={visible ? 'Hide password' : 'Show password'} icon={visible ? 'eye-off-outline' : 'eye-outline'} variant="secondary" onPress={() => setVisible(!visible)} />
          {!!error && <Text style={S.error}>{error}</Text>}
          <Button label="Sign in" onPress={submit} icon="log-in-outline" />
        </Card>
      </ScrollView>
    </KeyboardAvoidingView>
  </SafeAreaView>;
}
