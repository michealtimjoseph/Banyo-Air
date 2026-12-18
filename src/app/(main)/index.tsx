import { Countdown } from '@/features/countdown';
import { Button, C, Card, Icon, Page, Pill, S, type IconName } from '@/features/ui';
import { isAutomaticBoostActive, metrics } from '@/state/simulation';
import { useStore } from '@/state/store';
import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

const icons: IconName[] = ['thermometer-outline', 'water-outline', 'cloud-outline', 'sync-outline'];
export default function Dashboard() {
  const { data, account } = useStore();
  const autoBoost = isAutomaticBoostActive(data);
  const pendingBoosts = data.boostRequests.filter(request => request.status === 'Pending').length;
  const pendingInspections = data.maintenance.filter(record => record.inspection && record.status === 'Pending').length;
  const active = data.alerts.filter(a => a.resolvedAt === null);
  const reading = data.reading;
  const running = data.connected && !!reading?.rpm;
  const faulty = data.connected && data.fanTarget > 0 && !running;
  return <Page title="Banyo Air" subtitle={account?.role === 'administrator' ? 'Administrator dashboard' : 'Maintenance dashboard'}
    right={<Pressable accessibilityLabel="Open alerts" accessibilityRole="button" onPress={() => router.navigate('/alerts')} style={{ padding: 13, backgroundColor: C.card, borderRadius: 14 }}><Icon name="notifications-outline" /></Pressable>}>
    <Card style={{ backgroundColor: C.navy, borderColor: C.navy, padding: 20 }}>
      <View style={S.between}><View style={{ gap: 4, flex: 1 }}><Text style={{ fontSize: 14, color: C.onNavyMuted }}>Live monitoring</Text><Text style={{ fontSize: 22, color: '#fff', fontWeight: '800' }}>Restroom 01</Text></View><Pill label={data.connected ? '● Online' : '● Offline'} tone={data.connected ? 'green' : 'red'} /></View>
      <Text style={{ color: C.onNavyMuted, fontSize: 14 }}>Simulated device · BA-001</Text>
      <Text style={{ color: '#fff', fontSize: 16, fontWeight: '600' }}>{!data.connected ? 'Connection interrupted' : active.length ? 'Attention required' : 'Environmental conditions normal'}</Text>
      <Text style={{ color: C.onNavyMuted, fontSize: 12 }}>{reading ? 'Last reading ' + new Date(reading.time).toLocaleTimeString() : 'Waiting for reading'}</Text>
    </Card>
    <View style={S.between}><Text style={S.heading}>Sensor readings</Text><Pill label={data.connected ? 'Every 5s' : 'Last known'} tone={data.connected ? 'green' : 'gray'} /></View>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
      {metrics.map((metric, index) => {
        const exceeded = active.some(a => a.issue === metric.id || (metric.id === 'rpm' && a.issue === 'fan'));
        return <View key={metric.id} style={[S.card, { flexBasis: '46%', flexGrow: 1, gap: 9 }]}><Icon name={icons[index]} color={metric.color} size={25} /><Text style={S.muted}>{metric.label}</Text><Text style={{ fontSize: 25, fontWeight: '800', color: C.ink }}>{reading ? reading[metric.id] : '—'} <Text style={S.muted}>{metric.unit}</Text></Text><Pill label={!data.connected ? 'Stale' : exceeded ? 'Warning' : 'Normal'} tone={!data.connected ? 'gray' : exceeded ? 'amber' : 'green'} /></View>;
      })}
    </View>
    <Card>
      <View style={S.between}><Text style={S.heading}>Ventilation</Text><Pill label={!data.connected ? 'Offline' : faulty ? 'Malfunction' : running ? 'Running' : 'Standby'} tone={!data.connected || faulty ? 'red' : 'green'} /></View>
      <View style={S.row}><View style={{ backgroundColor: C.pale, borderRadius: 16, padding: 15 }}><Icon name="speedometer-outline" size={36} /></View><View style={{ flex: 1 }}><Text style={S.heading}>{!data.connected ? 'Device offline' : data.boostUntil ? 'Manual boost' : autoBoost ? 'Automatic boost' : data.settings.automatic ? 'Automatic mode' : 'Automatic mode off'}</Text><Text style={S.muted}>Target {data.fanTarget} RPM</Text></View>{data.boostUntil && <Countdown until={data.boostUntil} />}</View>
      {autoBoost && <Pill label="Odor threshold reached · automatic boost" tone="amber" />}
      <Text style={S.muted}>Automatic boost threshold: {data.settings.gas}% gas/odor response</Text>
      {pendingBoosts > 0 && <Pill label={account?.role === 'administrator' ? 'Boost request awaiting approval' : 'Boost request pending approval'} tone="amber" />}
      <Button label="Ventilation boost" icon="flash-outline" onPress={() => router.push('/boost')} />
    </Card>
    {account?.role === 'maintenance' && pendingInspections > 0 && <Card>
      <View style={S.between}><Text style={S.heading}>Inspection requests</Text><Pill label={String(pendingInspections) + ' new'} tone="amber" /></View>
      <Text style={S.body}>Manual inspections are awaiting acknowledgement.</Text>
      <Button label="View inspection requests" icon="clipboard-outline" onPress={() => router.navigate('/maintenance')} />
    </Card>}
    {active.length > 0 && <Card><Text style={S.heading}>Active alerts ({active.length})</Text>{active.slice(0, 3).map(a => <Text key={a.id} style={S.error}>• {a.title}</Text>)}<Button label="View alerts" variant="secondary" onPress={() => router.navigate('/alerts')} /></Card>}
  </Page>;
}
