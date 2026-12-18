import { useState } from 'react';
import { router } from 'expo-router';
import { Text, View } from 'react-native';
import { Button, C, Card, Empty, Field, Page, Pill, S, timeLabel } from '@/features/ui';
import { Countdown } from '@/features/countdown';
import { isAutomaticBoostActive } from '@/state/simulation';
import { useStore } from '@/state/store';

export default function BoostScreen() {
  const { account, data, requestBoost, startBoost, decideBoost, cancelBoost, deleteBoostHistory } = useStore();
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [deleting, setDeleting] = useState<string | null>(null);
  const admin = account?.role === 'administrator';
  const automaticBoost = isAutomaticBoostActive(data);
  const active = data.boostRequests.find(request => !request.automatic && request.status === 'Active');
  const pending = data.boostRequests.some(request => request.status === 'Pending');
  const available = data.connected && !pending && data.boostUntil === null;

  function report(result: string | undefined) {
    setError(result ?? '');
  }

  return <Page title="Ventilation boost" subtitle={admin ? "Monitor automatic boost and control manual ventilation" : "Monitor automatic boost and request manual ventilation"}>
    <Button label="Back to dashboard" icon="arrow-back" variant="secondary" onPress={() => router.navigate('/')} />
    <Card>
      <View style={S.between}><Text style={S.heading}>Fan status</Text><Pill label={!data.connected ? 'Offline' : data.boostUntil ? 'Manual boost' : automaticBoost ? 'Automatic boost' : data.fanTarget ? 'Automatic ventilation' : 'Standby'} tone={!data.connected ? 'red' : 'green'} /></View>
      <Text style={S.body}>Fan target {data.fanTarget} RPM · {data.connected ? data.reading?.rpm ?? '—' : '—'} RPM measured</Text>
      {data.boostUntil !== null && <><Countdown until={data.boostUntil} />
        {admin && <Button label="Cancel active boost" variant="danger" onPress={() => report(cancelBoost(active?.id))} />}
      </>}
      {!data.connected && <Text style={S.muted}>Reconnect the simulated device before starting a boost.</Text>}
    </Card>
    <Card>
      <View style={S.between}><Text style={[S.heading, { flex: 1 }]}>Automatic boost</Text><Pill label={automaticBoost ? 'Active' : data.settings.automatic ? 'Enabled' : 'Disabled'} tone={automaticBoost ? 'amber' : data.settings.automatic ? 'green' : 'gray'} /></View>
      <Text style={S.body}>Simulated odor response: {data.connected ? data.reading?.gas ?? '—' : '—'}%</Text>
      <Text style={S.body}>Required response: {data.settings.gas}% or higher</Text>
      <Text style={S.muted}>{automaticBoost ? 'Boost remains active until odor falls below the threshold.' : 'When enabled, the fan automatically boosts when the odor response reaches the configured threshold.'}</Text>
      {data.boostUntil !== null && automaticBoost && <Text style={S.muted}>Automatic boosting will continue after the manual countdown if the odor response remains elevated.</Text>}
      {admin && <Button label="Configure odor threshold" icon="settings-outline" variant="secondary" onPress={() => router.navigate('/settings')} />}
    </Card>
    {admin ? <Card>
      <Text style={S.heading}>Manual ventilation control</Text>
      <Text style={S.muted}>Start a {data.settings.boostMinutes}-minute boost directly. Review any pending maintenance request below.</Text>
      <Button label="Start manual boost" icon="flash-outline" disabled={!available} onPress={() => report(startBoost())} />
      {pending && <Text style={S.muted}>A maintenance request is awaiting your decision.</Text>}
    </Card> : <Card>
      <Text style={S.heading}>Request manual ventilation</Text>
      <Text style={S.muted}>Requests require administrator approval. Approved boosts run for {data.settings.boostMinutes} minutes.</Text>
      <Field label="Reason for request" value={reason} onChangeText={setReason} multiline placeholder="Describe why additional ventilation is needed" editable={available} />
      <Button label="Submit boost request" icon="flash-outline" disabled={!available} onPress={() => { const result = requestBoost(reason); report(result); if (!result) setReason(''); }} />
      {pending && <Text style={S.muted}>A request is awaiting administrator review.</Text>}
    </Card>}
    {!!error && <Text style={S.error}>{error}</Text>}
    <Text style={S.heading}>{admin ? 'Maintenance requests and boost history' : 'Ventilation boost history'}</Text>
    {!data.boostRequests.length && <Empty icon="flash-outline" title="No boost history" detail="Maintenance requests and automatic or manual boosts will appear here." />}
    {data.boostRequests.map(request => <Card key={request.id}>
      <View style={S.between}><Text style={[S.heading, { flex: 1 }]}>{request.automatic ? 'Automatic boost' : request.minutes + '-minute manual boost'}</Text><Pill label={request.status} tone={request.status === 'Pending' ? 'amber' : request.status === 'Active' || request.status === 'Completed' ? 'green' : request.status === 'Rejected' || request.status === 'Interrupted' ? 'red' : 'gray'} /></View>
      <Text style={S.body}>{request.reason}</Text>
      <Text style={S.muted}>{request.automatic ? 'Triggered ' : (request.initiatedDirectly ? 'Started by ' : 'Requested by ') + request.requesterName + ' · '}{timeLabel(request.requestedAt)}</Text>
      {request.decidedAt !== undefined && <Text style={S.muted}>{request.status === 'Rejected' ? 'Rejected' : 'Approved'} by {request.decidedBy} · {timeLabel(request.decidedAt)}</Text>}
      {request.finishedAt !== undefined && <Text style={S.muted}>Ended {timeLabel(request.finishedAt)}</Text>}
      {request.status === 'Pending' && <>
        {admin && <View style={S.row}>
          <View style={{ flex: 1 }}><Button label="Approve & start boost" disabled={!data.connected || data.boostUntil !== null} icon="checkmark-circle-outline" onPress={() => report(decideBoost(request.id, true))} /></View>
          <View style={{ flex: 1 }}><Button label="Reject" variant="danger" onPress={() => report(decideBoost(request.id, false))} /></View>
        </View>}
        {(admin || account?.id === request.requesterId) && <Button label="Cancel request" variant="secondary" onPress={() => report(cancelBoost(request.id))} />}
        {!admin && <Text style={{ color: C.amber }}>Awaiting administrator approval</Text>}
      </>}
      {admin && request.status !== 'Pending' && request.status !== 'Active' && (deleting === request.id ? <>
        <Text style={S.error}>Delete this boost history record?</Text>
        <Button label="Confirm delete" variant="danger" onPress={() => { report(deleteBoostHistory(request.id)); setDeleting(null); }} />
        <Button label="Keep record" variant="secondary" onPress={() => setDeleting(null)} />
      </> : <Button label="Delete boost history" icon="trash-outline" variant="danger" onPress={() => setDeleting(request.id)} />)}
    </Card>)}
  </Page>;
}
