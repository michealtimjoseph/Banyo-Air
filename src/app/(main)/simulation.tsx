import { router } from 'expo-router';
import { Text, View } from 'react-native';
import { Button, Card, Choice, Icon, Page, Pill, S } from '@/features/ui';
import { scenarios } from '@/state/simulation';
import { useStore } from '@/state/store';

export default function Simulation() {
  const { data, scenario, connect } = useStore();
  return <Page title="Simulation control" subtitle="Demonstrate environmental and device behavior">
    <Button label="Back to dashboard" icon="arrow-back" variant="secondary" onPress={() => router.navigate('/')} />
    <Card><View style={S.between}><Text style={S.heading}>Device connection</Text><Pill label={data.connected ? 'Connected' : 'Disconnected'} tone={data.connected ? 'green' : 'red'} /></View>
      <Button label={data.connected ? 'Disconnect device' : 'Connect device'} icon={data.connected ? 'unlink-outline' : 'link-outline'} variant={data.connected ? 'danger' : 'primary'} onPress={() => connect(!data.connected)} /></Card>
    {scenarios.map(s => <Card key={s.id}><View style={S.between}><View style={{ flex: 1 }}><Text style={S.heading}>{s.title}</Text><Text style={S.muted}>{s.description}</Text></View>{data.scenario === s.id && <Icon name="checkmark-circle" />}</View><Choice label={data.scenario === s.id ? 'Active · apply again' : 'Apply scenario'} selected={data.scenario === s.id} onPress={() => scenario(s.id)} /></Card>)}
    <Button label="Return to normal conditions" icon="refresh-outline" onPress={() => scenario('normal')} />
  </Page>;
}
