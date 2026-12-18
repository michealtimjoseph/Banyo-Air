import { useState } from 'react';
import { Text, View } from 'react-native';
import { Button, C, Card, Choice, DetailsToggle, Empty, Field, Icon, Page, Pill, S, timeLabel } from '@/features/ui';
import { canDeleteMaintenance } from '@/state/operations';
import type { Maintenance } from '@/state/simulation';
import { useStore } from '@/state/store';

const statuses = ['Pending', 'In progress', 'Completed'] as const;

function Detail({ label, value }: { label: string; value: string }) {
  return <View style={{ gap: 3 }}>
    <Text style={S.label}>{label}</Text>
    <Text style={S.body}>{value}</Text>
  </View>;
}

function RecordDetails({ record }: { record: Maintenance }) {
  const inspection = record.inspection;
  return <View style={{ gap: 14, borderTopWidth: 1, borderTopColor: C.border, paddingTop: 14 }}>
    {inspection && <Detail label="Inspection reason" value={inspection.description} />}
    <Detail label={inspection ? 'Maintenance actions' : 'Notes'} value={record.notes.trim() || (inspection ? 'No actions recorded yet.' : 'No notes recorded.')} />
    {inspection && <View style={{ padding: 12, borderRadius: 12, backgroundColor: C.bg, gap: 12 }}>
      <Text style={S.label}>Inspection activity</Text>
      <Detail label="Requested" value={inspection.requestedBy + '\n' + timeLabel(inspection.requestedAt)} />
      {inspection.acknowledgedAt !== undefined && <Detail label="Acknowledged" value={(inspection.acknowledgedBy ?? record.assignedTo) + '\n' + timeLabel(inspection.acknowledgedAt)} />}
      {inspection.actionsRecordedAt !== undefined && <Detail label="Actions recorded" value={(inspection.actionsRecordedBy ?? record.assignedTo) + '\n' + timeLabel(inspection.actionsRecordedAt)} />}
      {inspection.closedAt !== undefined && <Detail label="Closed" value={(inspection.closedBy ?? record.assignedTo) + '\n' + timeLabel(inspection.closedAt)} />}
    </View>}
    <Text style={S.muted}>Last updated {timeLabel(record.updatedAt)}</Text>
  </View>;
}

function RecordForm({ record, onChange, onSave, onCancel }: {
  record: Maintenance; onChange: (record: Maintenance) => void; onSave: () => void; onCancel: () => void;
}) {
  return <View style={{ gap: 12 }}>
    <Text style={S.heading}>{record.inspection ? 'Record maintenance actions' : record.id ? 'Edit record' : 'New record'}</Text>
    {!record.inspection && <>
      <Field label="Task title" value={record.title} onChangeText={title => onChange({ ...record, title })} placeholder="Inspect exhaust fan" />
      <Field label="Assigned personnel" value={record.assignedTo} onChangeText={assignedTo => onChange({ ...record, assignedTo })} />
    </>}
    <Field label={record.inspection ? 'Maintenance actions' : 'Notes'} value={record.notes} onChangeText={notes => onChange({ ...record, notes })} multiline placeholder="Describe work performed and findings" />
    {!record.inspection && <>
      <Text style={S.label}>Status</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {statuses.map(status => <Choice key={status} label={status} selected={record.status === status} onPress={() => onChange({ ...record, status })} />)}
      </View>
    </>}
    <Button label={record.inspection ? 'Save maintenance actions' : 'Save record'} onPress={onSave} />
    <Button label="Cancel" variant="secondary" onPress={onCancel} />
  </View>;
}

export default function MaintenanceScreen() {
  const { data, account, saveMaintenance, deleteMaintenance, requestInspection, acknowledgeInspection, closeInspection } = useStore();
  const admin = account?.role === 'administrator';
  const [editing, setEditing] = useState<Maintenance | null>(null);
  const [requesting, setRequesting] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [expanded, setExpanded] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [filter, setFilter] = useState<'All' | Maintenance['status']>('All');
  const [error, setError] = useState('');

  function start(record?: Maintenance) {
    setEditing(record ?? { id: '', title: '', notes: '', status: 'Pending', assignedTo: account?.name ?? '', updatedAt: Date.now() });
    setExpanded(record?.id ?? null);
    setDeleting(null);
    setError('');
  }

  function save() {
    if (!editing) return;
    const result = saveMaintenance(editing);
    setError(result ?? '');
    if (!result) {
      setEditing(null);
      setFilter('All');
    }
  }

  function changeFilter(value: typeof filter) {
    setFilter(value);
    setDeleting(null);
    if (!editing) {
      setExpanded(null);
      setError('');
    }
  }

  const list = data.maintenance.filter(record => filter === 'All' || record.status === filter);
  const pending = data.maintenance.filter(record => record.inspection && record.status === 'Pending').length;

  return <Page title="Maintenance" subtitle={admin ? 'Request inspections and review service history' : 'Inspection requests and maintenance actions'}>
    {admin && !requesting && <Button label="Request manual inspection" icon="add-circle-outline" onPress={() => { setRequesting(true); setError(''); }} />}
    {admin && requesting && <Card>
      <Text style={S.heading}>Manual inspection request</Text>
      <Field label="Inspection title" value={title} onChangeText={setTitle} placeholder="Inspect exhaust fan" />
      <Field label="Inspection reason" value={description} onChangeText={setDescription} multiline placeholder="Describe what needs to be inspected" />
      <Button label="Send inspection request" onPress={() => {
        const result = requestInspection(title, description);
        setError(result ?? '');
        if (!result) { setRequesting(false); setTitle(''); setDescription(''); setFilter('All'); }
      }} />
      <Button label="Cancel" variant="secondary" onPress={() => setRequesting(false)} />
    </Card>}
    {!admin && pending > 0 && <Card style={{ backgroundColor: C.pale, borderColor: C.border }}>
      <View style={S.between}><Text style={S.heading}>New inspection requests</Text><Pill label={String(pending)} tone="amber" /></View>
      <Button label="View pending requests" variant="secondary" onPress={() => changeFilter('Pending')} />
    </Card>}
    {!admin && !editing && <Button label="New maintenance record" icon="add-circle-outline" onPress={() => start()} />}
    {!admin && editing?.id === '' && <Card><RecordForm record={editing} onChange={setEditing} onSave={save} onCancel={() => { setEditing(null); setError(''); }} /></Card>}
    {!!error && !editing?.id && <Text style={S.error}>{error}</Text>}
    <View style={S.between}><Text style={S.heading}>Records</Text><Text style={S.muted}>{list.length} {list.length === 1 ? 'record' : 'records'}</Text></View>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {(['All', ...statuses] as const).map(status => <Choice key={status} label={status} selected={filter === status} onPress={() => changeFilter(status)} />)}
    </View>
    {!list.length && <Empty icon="clipboard-outline" title="No maintenance records" detail="Inspection requests and service records will appear here." />}
    {list.map(record => {
      const isExpanded = expanded === record.id;
      const editingRecord = editing?.id === record.id ? editing : null;
      const removable = canDeleteMaintenance(record, account?.role);
      return <Card key={record.id} style={{ gap: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}>
          <View style={{ padding: 10, borderRadius: 12, backgroundColor: C.pale }}><Icon name={record.inspection ? 'clipboard-outline' : 'construct-outline'} size={21} /></View>
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={S.muted}>{record.inspection ? 'Manual inspection' : 'Service record'}</Text>
            <Text style={S.heading} numberOfLines={isExpanded ? undefined : 2}>{record.title}</Text>
          </View>
          <Pill label={record.inspection && record.status === 'Completed' ? 'Closed' : record.status} tone={record.status === 'Completed' ? 'green' : record.status === 'In progress' ? 'amber' : 'gray'} />
        </View>
        <View style={{ gap: 4 }}>
          <View style={S.row}><Icon name="person-outline" size={15} color={C.muted} /><Text style={[S.muted, { flex: 1 }]} numberOfLines={isExpanded ? undefined : 1}>{record.assignedTo || 'Awaiting assignment'}</Text></View>
          <View style={S.row}><Icon name="calendar-outline" size={15} color={C.muted} /><Text style={S.muted}>{new Date(record.updatedAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}</Text></View>
        </View>
        {isExpanded && !editingRecord && <RecordDetails record={record} />}
        {isExpanded && !admin && record.inspection && record.status === 'Pending' && <Button label="Acknowledge inspection" icon="checkmark-circle-outline" onPress={() => {
          setError(acknowledgeInspection(record.id) ?? '');
          setFilter('All');
        }} />}
        {isExpanded && !admin && record.inspection && record.status === 'In progress' && !editingRecord && <>
          <Button label="Record maintenance actions" variant="secondary" icon="create-outline" onPress={() => start(record)} />
          <Button label="Close inspection request" disabled={!record.notes.trim()} onPress={() => setError(closeInspection(record.id) ?? '')} />
          {!record.notes.trim() && <Text style={S.muted}>Save maintenance actions before closing this request.</Text>}
        </>}
        {isExpanded && !admin && !record.inspection && !editingRecord && <Button label="Edit record" variant="secondary" icon="create-outline" onPress={() => start(record)} />}
        {isExpanded && editingRecord && <View style={{ borderTopWidth: 1, borderTopColor: C.border, paddingTop: 12 }}>
          <RecordForm record={editingRecord} onChange={setEditing} onSave={save} onCancel={() => { setEditing(null); setError(''); }} />
          {!!error && <Text style={S.error}>{error}</Text>}
        </View>}
        {deleting === record.id ? <View style={{ backgroundColor: '#FCEBE9', padding: 12, borderRadius: 12, gap: 10 }}>
          <Text style={S.error}>{record.inspection && record.status !== 'Completed' ? 'Remove this open inspection request?' : 'Delete this maintenance record?'}</Text>
          <Button label="Confirm delete" variant="danger" onPress={() => {
            const result = deleteMaintenance(record.id);
            setError(result ?? '');
            setDeleting(null);
            if (!result) {
              if (editing?.id === record.id) setEditing(null);
              if (expanded === record.id) setExpanded(null);
            }
          }} />
          <Button label="Keep record" variant="secondary" onPress={() => setDeleting(null)} />
        </View> : <View style={S.row}>
          <DetailsToggle expanded={isExpanded} onPress={() => {
            setExpanded(isExpanded ? null : record.id);
            setDeleting(null);
            if (!editing) setError('');
          }} />
          {removable && <Button label="Delete" variant="danger" icon="trash-outline" onPress={() => { setDeleting(record.id); setError(''); }} />}
        </View>}
        {isExpanded && !removable && record.inspection && record.status === 'In progress' && <Text style={S.muted}>This request can be deleted once the inspection is closed.</Text>}
      </Card>;
    })}
  </Page>;
}
