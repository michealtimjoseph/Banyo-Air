import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import * as operations from './operations';
import { initialData, tick, setScenario, id, type Account, type Data, type Maintenance, type Scenario, type Settings } from './simulation';

const KEY = '@banyo-air/data/v1';
type Store = {
  data: Data; account: Account | undefined; ready: boolean; storageError: string; retry: () => void;
  login: (email: string, password: string) => string | undefined; logout: () => void;
  scenario: (scenario: Scenario) => void; connect: (connected: boolean) => void;
  requestBoost: (reason: string) => string | undefined; startBoost: () => string | undefined; decideBoost: (id: string, approve: boolean) => string | undefined; cancelBoost: (id?: string) => string | undefined; deleteBoostHistory: (id: string) => string | undefined; updateSettings: (settings: Settings) => void;
  acknowledge: (id: string) => void; deleteAlert: (id: string) => string | undefined; saveAccount: (account: Account) => string | undefined; deleteAccount: (id: string) => string | undefined;
  requestInspection: (title: string, description: string, alertId?: string) => string | undefined;
  acknowledgeInspection: (id: string) => string | undefined; closeInspection: (id: string) => string | undefined;
  saveMaintenance: (record: Maintenance) => string | undefined; deleteMaintenance: (id: string) => string | undefined;
};
const Context = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState(initialData);
  const [ready, setReady] = useState(false);
  const [storageError, setStorageError] = useState('');
  const current = useRef(data);
  const writes = useRef(Promise.resolve());

  const persist = useCallback((next: Data) => {
    writes.current = writes.current.then(async () => {
      try {
        await AsyncStorage.setItem(KEY, JSON.stringify(next));
        setStorageError('');
      } catch {
        setStorageError('Changes could not be saved. Tap Retry to save again.');
      }
    });
  }, []);

  const commit = useCallback((update: (previous: Data) => Data) => {
    const next = update(current.current);
    current.current = next;
    setData(next);
    persist(next);
  }, [persist]);

  const load = useCallback(async () => {
    try {
      const stored = await AsyncStorage.getItem(KEY);
      const restored: Data = stored ? JSON.parse(stored) : initialData();
      if (restored.version !== 1 || !Array.isArray(restored.accounts)) throw new Error('Invalid data');
      const next = tick({ ...restored, boostRequests: restored.boostRequests ?? [] });
      current.current = next;
      setData(next);
      setReady(true);
      setStorageError('');
      persist(next);
    } catch {
      setStorageError('Unable to load saved application data. Tap Retry.');
    }
  }, [persist]);

  useEffect(() => { void Promise.resolve().then(load); }, [load]);
  useEffect(() => {
    if (!ready) return;
    const interval = setInterval(() => commit(tick), 5000);
    const listener = AppState.addEventListener('change', state => {
      if (state === 'active') commit(tick);
    });
    return () => { clearInterval(interval); listener.remove(); };
  }, [ready, commit]);

  useEffect(() => {
    if (!ready || data.boostUntil === null) return;
    const timeout = setTimeout(() => commit(tick), Math.max(0, data.boostUntil - Date.now()));
    return () => clearTimeout(timeout);
  }, [ready, data.boostUntil, commit]);

  const active = () => current.current.accounts.find(a => a.id === current.current.session);
  const admin = () => active()?.role === 'administrator';
  const perform = (operation: (previous: Data) => Data | string) => {
    const result = operation(current.current);
    if (typeof result === 'string') return result;
    commit(() => result);
  };
  const account = data.accounts.find(a => a.id === data.session);
  const value: Store = {
    data, account, ready, storageError,
    retry: () => ready ? persist(current.current) : void load(),
    login: (email, password) => {
      const found = current.current.accounts.find(a => a.email.toLowerCase() === email.trim().toLowerCase() && a.password === password);
      if (!found) return 'Invalid email or password.';
      commit(d => ({ ...d, session: found.id }));
    },
    logout: () => commit(d => ({ ...d, session: null })),
    scenario: scenario => { if (active()) commit(d => setScenario(d, scenario)); },
    connect: connected => { if (active()) commit(d => setScenario(d, connected ? 'normal' : 'offline')); },
    requestBoost: reason => perform(d => operations.requestBoost(d, reason)),
    startBoost: () => perform(d => operations.startBoost(d)),
    decideBoost: (requestId, approve) => perform(d => operations.decideBoost(d, requestId, approve)),
    cancelBoost: requestId => perform(d => operations.cancelBoost(d, requestId)),
    deleteBoostHistory: requestId => perform(d => operations.deleteBoostHistory(d, requestId)),
    updateSettings: settings => { if (admin()) commit(d => tick({ ...d, settings })); },
    acknowledge: alertId => { if (active()) commit(d => ({ ...d, alerts: d.alerts.map(a => a.id === alertId ? { ...a, acknowledged: true } : a) })); },
    deleteAlert: alertId => perform(d => operations.deleteAlert(d, alertId)),
    saveAccount: candidate => {
      if (!admin()) return 'Administrator access is required.';
      const { accounts, session } = current.current;
      const normalized = { ...candidate, name: candidate.name.trim(), email: candidate.email.trim().toLowerCase() };
      if (!normalized.name || !/^\S+@\S+\.\S+$/.test(normalized.email) || normalized.password.length < 6) return 'Enter a name, valid email and password of at least 6 characters.';
      if (accounts.some(a => a.id !== candidate.id && a.email.toLowerCase() === normalized.email)) return 'Email is already in use.';
      if (candidate.id === session && candidate.role !== 'administrator') return 'You cannot change your own administrator role.';
      commit(d => ({ ...d, accounts: candidate.id ? d.accounts.map(a => a.id === candidate.id ? normalized : a) : [...d.accounts, { ...normalized, id: id() }] }));
    },
    deleteAccount: accountId => {
      if (!admin()) return 'Administrator access is required.';
      if (accountId === current.current.session) return 'You cannot delete the signed-in account.';
      commit(d => ({ ...d, accounts: d.accounts.filter(a => a.id !== accountId) }));
    },
    requestInspection: (title, description, alertId) => perform(d => operations.requestInspection(d, title, description, alertId)),
    acknowledgeInspection: recordId => perform(d => operations.acknowledgeInspection(d, recordId)),
    closeInspection: recordId => perform(d => operations.closeInspection(d, recordId)),
    saveMaintenance: record => perform(d => operations.saveMaintenance(d, record)),
    deleteMaintenance: recordId => perform(d => operations.deleteMaintenance(d, recordId)),
  };
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useStore() {
  const store = useContext(Context);
  if (!store) throw new Error('StoreProvider is missing');
  return store;
}
