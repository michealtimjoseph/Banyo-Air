import { Button, C, Card, Field, LinkRow, Page, Pill, S } from '@/features/ui';
import { defaults } from '@/state/simulation';
import { useStore } from '@/state/store';
import { router } from 'expo-router';
import { useState } from 'react';
import { Switch, Text, View } from 'react-native';

export default function SettingsScreen() {
  const { data, account, logout, updateSettings } = useStore();
  const [temperature, setTemperature] = useState(String(data.settings.temperature));
  const [humidity, setHumidity] = useState(String(data.settings.humidity));
  const [gas, setGas] = useState(String(data.settings.gas));
  const [minutes, setMinutes] = useState(String(data.settings.boostMinutes));
  const [automatic, setAutomatic] = useState(data.settings.automatic);
  const [message, setMessage] = useState('');
  const [error, setError] = useState(false);
  const admin = account?.role === 'administrator';
  function save() {
    const nums = [temperature, humidity, gas, minutes].map(v => v.trim() ? Number(v) : NaN);
    if (nums.some(n => !Number.isFinite(n)) || nums[0] < 0 || nums[0] > 60 || nums[1] < 1 || nums[1] > 100 || nums[2] < 1 || nums[2] > 100 || nums[3] < 1 || nums[3] > 60 || !Number.isInteger(nums[3])) {
      setMessage('Enter valid thresholds (0–60 °C, 1–100%) and a boost duration of 1–60 whole minutes.'); setError(true); return;
    }
    updateSettings({ temperature: nums[0], humidity: nums[1], gas: nums[2], boostMinutes: nums[3], automatic });
    setMessage('Settings saved.'); setError(false);
  }
  return <Page title="Settings" subtitle="Manage your account and ventilation preferences">
    <Card><Text style={S.heading}>{account?.name}</Text><Text style={S.muted}>{account?.email}</Text><Pill label={admin ? 'Administrator' : 'Maintenance personnel'} />
      <Button label="Sign out" variant="danger" icon="log-out-outline" onPress={logout} />
    </Card>
    <Card><LinkRow label="Simulation controls" detail="Environmental scenarios and device connection" icon="flask-outline" onPress={() => router.push('/simulation')} />
      {admin && <LinkRow label="User management" detail="Create, edit and remove mock accounts" icon="people-outline" onPress={() => router.push('/users')} />}
    </Card>
    <Card><Text style={S.heading}>Ventilation settings</Text>
      {admin ? <>
        <View style={S.between}><View style={{ flex: 1 }}><Text style={S.body}>Automatic ventilation</Text><Text style={S.muted}>Ventilate at temperature or humidity thresholds; boost at the gas/odor threshold</Text></View><Switch accessibilityLabel="Automatic ventilation" value={automatic} onValueChange={setAutomatic} trackColor={{ true: C.primary }} /></View>
        <Field label="Temperature threshold (°C)" keyboardType="decimal-pad" value={temperature} onChangeText={setTemperature} />
        <Field label="Humidity threshold (%)" keyboardType="decimal-pad" value={humidity} onChangeText={setHumidity} />
        <Field label="Gas/odor boost threshold (%)" keyboardType="decimal-pad" value={gas} onChangeText={setGas} />
        <Field label="Manual boost duration (minutes)" keyboardType="number-pad" value={minutes} onChangeText={setMinutes} />
        {!!message && <Text style={error ? S.error : { color: C.primary }}>{message}</Text>}
        <Button label="Save settings" onPress={save} />
        <Button label="Reset to defaults" variant="secondary" onPress={() => { setTemperature(String(defaults.temperature)); setHumidity(String(defaults.humidity)); setGas(String(defaults.gas)); setMinutes(String(defaults.boostMinutes)); setAutomatic(defaults.automatic); setMessage('Default values loaded. Save to apply.'); setError(false); }} />
      </> : <>
        <Text style={S.body}>Automatic ventilation: {data.settings.automatic ? 'Enabled' : 'Disabled'}</Text>
        <Text style={S.body}>Temperature: {data.settings.temperature} °C</Text><Text style={S.body}>Humidity: {data.settings.humidity}%</Text><Text style={S.body}>Gas/odor boost threshold: {data.settings.gas}%</Text><Text style={S.body}>Manual boost: {data.settings.boostMinutes} minutes</Text>
        <Text style={S.muted}>An administrator can edit these settings.</Text>
      </>}
    </Card>
  </Page>;
}
