import { useState } from 'react';
import { router } from 'expo-router';
import { Text, View } from 'react-native';
import { Button, Card, Choice, Field, Page, Pill, S } from '@/features/ui';
import { type Account, type Role } from '@/state/simulation';
import { useStore } from '@/state/store';

export default function Users() {
  const { data, account, saveAccount, deleteAccount } = useStore();
  const [editing, setEditing] = useState<Account | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [error, setError] = useState('');
  function start(user?: Account) { setEditing(user ?? { id: '', name: '', email: '', password: '', role: 'maintenance' }); setError(''); }
  return <Page title="User management" subtitle="Administer local prototype accounts">
    <Button label="Back to settings" icon="arrow-back" variant="secondary" onPress={() => router.navigate('/settings')} />
    {!editing && <Button label="Add user" icon="person-add-outline" onPress={() => start()} />}
    {editing && <Card><Text style={S.heading}>{editing.id ? 'Edit user' : 'Add user'}</Text>
      <Field label="Full name" value={editing.name} onChangeText={name => setEditing({ ...editing, name })} />
      <Field label="Email" value={editing.email} onChangeText={email => setEditing({ ...editing, email })} keyboardType="email-address" autoCapitalize="none" />
      <Field label="Mock password" value={editing.password} onChangeText={password => setEditing({ ...editing, password })} secureTextEntry />
      <Text style={S.label}>Role</Text><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{(['administrator', 'maintenance'] as Role[]).map(role => <Choice key={role} label={role === 'administrator' ? 'Administrator' : 'Maintenance'} selected={editing.role === role} onPress={() => setEditing({ ...editing, role })} />)}</View>
      <Button label="Save user" onPress={() => { const result = saveAccount(editing); if (result) { setError(result); return; } setEditing(null); setError(''); }} />
      <Button label="Cancel" variant="secondary" onPress={() => { setEditing(null); setError(''); }} />
    </Card>}
    {!!error && <Text style={S.error}>{error}</Text>}
    {data.accounts.map(user => <Card key={user.id}><View style={S.between}><Text style={[S.heading, { flex: 1 }]}>{user.name}</Text><Pill label={user.role === 'administrator' ? 'Admin' : 'Maintenance'} /></View>
      <Text style={S.muted}>{user.email}{account?.id === user.id ? ' · You' : ''}</Text>
      {deleting === user.id ? <><Text style={S.error}>Delete this account?</Text><Button label="Confirm delete" variant="danger" onPress={() => { const result = deleteAccount(user.id); setError(result ?? ''); setDeleting(null); if (editing?.id === user.id) setEditing(null); }} /><Button label="Keep user" variant="secondary" onPress={() => setDeleting(null)} /></> : <View style={S.row}><View style={{ flex: 1 }}><Button label="Edit" variant="secondary" onPress={() => start(user)} icon="create-outline" /></View>{account?.id !== user.id && <View style={{ flex: 1 }}><Button label="Delete" variant="danger" onPress={() => setDeleting(user.id)} icon="trash-outline" /></View>}</View>}
    </Card>)}
  </Page>;
}
