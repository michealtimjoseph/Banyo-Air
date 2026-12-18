import { useState } from 'react';
import { Text, View } from 'react-native';
import { Button, C, Card, Choice, DetailsToggle, Empty, Icon, Page, Pill, S, timeLabel, type IconName } from '@/features/ui';
import { useStore } from '@/state/store';
import type { Issue } from '@/state/simulation';

const filters = ['All', 'Active', 'New', 'Resolved'] as const;
const icons: Record<Issue, IconName> = {
  humidity: 'water-outline',
  gas: 'cloud-outline',
  temperature: 'thermometer-outline',
  fan: 'construct-outline',
  offline: 'cloud-offline-outline',
};

export default function Alerts() {
  const { data, account, acknowledge, requestInspection, deleteAlert } = useStore();
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [filter, setFilter] = useState<typeof filters[number]>('All');
  const [expanded, setExpanded] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const list = data.alerts.filter(alert =>
    filter === 'All' ||
    filter === 'Active' && alert.resolvedAt === null ||
    filter === 'Resolved' && alert.resolvedAt !== null ||
    filter === 'New' && !alert.acknowledged,
  );

  return <Page title="Alerts" subtitle="Environmental and device events">
    <View style={S.between}><Text style={S.heading}>Alert records</Text><Text style={S.muted}>{list.length} {list.length === 1 ? 'alert' : 'alerts'}</Text></View>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {filters.map(value => <Choice key={value} label={value} selected={value === filter} onPress={() => {
        setFilter(value);
        setExpanded(null);
        setDeleting(null);
        setError('');
        setMessage('');
      }} />)}
    </View>
    {!!message && <Text style={S.body}>{message}</Text>}
    {!!error && <Text style={S.error}>{error}</Text>}
    {!list.length && <Empty icon="notifications-off-outline" title="No alerts" detail="Environmental conditions and device events will appear here." />}
    {list.map(alert => {
      const resolved = alert.resolvedAt !== null;
      const isExpanded = expanded === alert.id;
      const tone = resolved ? 'green' : 'red';
      const inspectionRequested = data.maintenance.some(record => record.inspection?.alertId === alert.id && record.status !== 'Completed');
      return <Card key={alert.id} style={{ gap: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}>
          <View style={{ padding: 10, borderRadius: 12, backgroundColor: resolved ? C.pale : '#FCEBE9' }}>
            <Icon name={icons[alert.issue]} size={21} color={resolved ? C.primary : C.red} />
          </View>
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={S.muted}>{alert.issue === 'fan' || alert.issue === 'offline' ? 'Device alert' : 'Environmental alert'}</Text>
            <Text style={S.heading} numberOfLines={isExpanded ? undefined : 2}>{alert.title}</Text>
          </View>
          <Pill label={resolved ? 'Resolved' : 'Active'} tone={tone} />
        </View>
        <View style={S.between}>
          <View style={[S.row, { flex: 1 }]}><Icon name="calendar-outline" size={15} color={C.muted} />
            <Text style={[S.muted, { flex: 1 }]}>{new Date(alert.time).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}</Text>
          </View>
          <Pill label={alert.acknowledged ? 'Acknowledged' : 'New'} tone={alert.acknowledged ? 'gray' : 'amber'} />
        </View>
        {isExpanded && <View style={{ gap: 12, borderTopWidth: 1, borderTopColor: C.border, paddingTop: 14 }}>
          <View style={{ gap: 4 }}><Text style={S.label}>Alert details</Text><Text style={S.body}>{alert.detail}</Text></View>
          <View style={{ padding: 12, borderRadius: 12, backgroundColor: C.bg, gap: 6 }}>
            <Text style={S.label}>Detected</Text><Text style={S.body}>{timeLabel(alert.time)}</Text>
            <Text style={S.label}>Resolution</Text><Text style={S.body}>{alert.resolvedAt === null ? 'Condition still active' : timeLabel(alert.resolvedAt)}</Text>
          </View>
          {account?.role === 'administrator' && !resolved && (inspectionRequested
            ? <Pill label="Inspection requested" tone="amber" />
            : <Button label="Request inspection" icon="clipboard-outline" variant="secondary" onPress={() => {
              const result = requestInspection('Inspect: ' + alert.title, alert.detail, alert.id);
              setError(result ?? '');
              setMessage(result ? '' : 'Inspection request sent to maintenance personnel.');
            }} />)}
          {!alert.acknowledged && <Button label="Acknowledge alert" variant="secondary" icon="checkmark-circle-outline" onPress={() => acknowledge(alert.id)} />}
        </View>}
        {deleting === alert.id ? <View style={{ backgroundColor: '#FCEBE9', padding: 12, borderRadius: 12, gap: 10 }}>
          <Text style={S.error}>Delete this resolved alert?</Text>
          <Button label="Confirm delete" variant="danger" onPress={() => {
            const result = deleteAlert(alert.id);
            setError(result ?? '');
            setDeleting(null);
            if (!result && isExpanded) setExpanded(null);
          }} />
          <Button label="Keep record" variant="secondary" onPress={() => setDeleting(null)} />
        </View> : <View style={S.row}>
          <DetailsToggle expanded={isExpanded} onPress={() => {
            setExpanded(isExpanded ? null : alert.id);
            setDeleting(null);
            setError('');
            setMessage('');
          }} />
          {resolved && <Button label="Delete" variant="danger" icon="trash-outline" onPress={() => { setDeleting(alert.id); setError(''); }} />}
        </View>}
      </Card>;
    })}
  </Page>;
}
