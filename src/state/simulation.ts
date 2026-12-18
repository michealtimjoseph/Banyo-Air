export type Role = 'administrator' | 'maintenance';
export type Scenario = 'normal' | 'humidity' | 'gas' | 'fan' | 'offline';
export type Metric = 'temperature' | 'humidity' | 'gas' | 'rpm';
export type Reading = Record<Metric, number> & { time: number };
export type Account = { id: string; name: string; email: string; password: string; role: Role };
export type Inspection = {
  requestedBy: string; requestedAt: number; description: string; alertId?: string;
  acknowledgedBy?: string; acknowledgedAt?: number; actionsRecordedBy?: string; actionsRecordedAt?: number; closedBy?: string; closedAt?: number;
};
export type Maintenance = { id: string; title: string; notes: string; status: 'Pending' | 'In progress' | 'Completed'; updatedAt: number; assignedTo: string; inspection?: Inspection };
export type BoostRequest = {
  id: string; requesterId: string | null; requesterName: string | null; reason: string; minutes: number | null;
  requestedAt: number; status: 'Pending' | 'Active' | 'Rejected' | 'Cancelled' | 'Completed' | 'Interrupted';
  automatic?: boolean; initiatedDirectly?: boolean; decidedBy?: string; decidedAt?: number; startedAt?: number; finishedAt?: number;
};
export type Issue = 'humidity' | 'gas' | 'temperature' | 'fan' | 'offline';
export type Event = { id: string; issue: Issue; title: string; detail: string; time: number; resolvedAt: number | null; acknowledged: boolean };
export type Settings = { temperature: number; humidity: number; gas: number; boostMinutes: number; automatic: boolean };
export type Data = {
  version: 1; clock: number; accounts: Account[]; session: string | null; maintenance: Maintenance[];
  boostRequests: BoostRequest[]; settings: Settings; scenario: Scenario; connected: boolean; boostUntil: number | null;
  history: Reading[]; alerts: Event[]; reading: Reading | null; fanTarget: number;
};

export const mockAccounts: Account[] = [
  { id: 'admin', name: 'System Administrator', email: 'admin@banyoair.com', password: 'admin123', role: 'administrator' },
  { id: 'maintenance', name: 'Maintenance Personnel', email: 'maintenance@banyoair.com', password: 'maint123', role: 'maintenance' },
];
export const scenarios: { id: Scenario; title: string; description: string }[] = [
  { id: 'normal', title: 'Normal conditions', description: 'Typical temperature, humidity and gas response' },
  { id: 'humidity', title: 'High humidity', description: 'Humidity rises above the default threshold' },
  { id: 'gas', title: 'Elevated gas response', description: 'Simulate elevated odor response and automatic boost' },
  { id: 'fan', title: 'Fan malfunction', description: 'Fan receives a command but reports zero RPM' },
  { id: 'offline', title: 'Device offline', description: 'Connection is lost and readings stop updating' },
];
export const metrics: { id: Metric; label: string; unit: string; color: string }[] = [
  { id: 'temperature', label: 'Temperature', unit: '°C', color: '#E28B40' },
  { id: 'humidity', label: 'Humidity', unit: '%', color: '#0068D8' },
  { id: 'gas', label: 'Gas response', unit: '%', color: '#775BC2' },
  { id: 'rpm', label: 'Fan speed', unit: 'RPM', color: '#002878' },
];
export const defaults: Settings = { temperature: 32, humidity: 70, gas: 60, boostMinutes: 5, automatic: true };

export function initialData(): Data {
  return { version: 1, clock: 0, accounts: mockAccounts.map(a => ({ ...a })), session: null, maintenance: [], boostRequests: [], settings: { ...defaults },
    scenario: 'normal', connected: true, boostUntil: null, history: [], alerts: [], reading: null, fanTarget: 0 };
}

export function id() {
  return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
}

const messages: Record<Issue, [string, string]> = {
  humidity: ['High humidity', 'Humidity exceeds the configured threshold.'],
  gas: ['Elevated gas response', 'Gas sensor response exceeds the configured threshold.'],
  temperature: ['High temperature', 'Temperature exceeds the configured threshold.'],
  fan: ['Fan malfunction', 'The simulated fan is reporting zero RPM despite an active command.'],
  offline: ['Device offline', 'The simulated ventilation device has disconnected.'],
};

function reconcileAlerts(alerts: Event[], issues: Issue[], time: number): Event[] {
  const updated = alerts.map(alert => alert.resolvedAt === null && !issues.includes(alert.issue)
    ? { ...alert, resolvedAt: time } : alert);
  const started = issues.filter(issue => !updated.some(alert => alert.issue === issue && alert.resolvedAt === null))
    .map(issue => ({ id: id(), issue, title: messages[issue][0], detail: messages[issue][1], time, resolvedAt: null, acknowledged: false }));
  return [...started, ...updated];
}
function retainHistory(history: Reading[], time: number) {
  return history.filter(reading => reading.time >= time - 86400000).slice(-17280);
}

export function isAutomaticBoostActive(data: Data): boolean {
  return data.boostRequests.some(request => request.automatic && request.status === 'Active');
}

function reconcileAutomaticBoost(requests: BoostRequest[], data: Data, gas: number | null, time: number): BoostRequest[] {
  const required = data.connected && data.settings.automatic && gas !== null && gas >= data.settings.gas;
  const active = requests.some(request => request.automatic && request.status === 'Active');
  if (required && !active) {
    const boost: BoostRequest = {
      id: id(), requesterId: null, requesterName: null, minutes: null, requestedAt: time,
      reason: 'Odor response reached ' + gas + '% (threshold ' + data.settings.gas + '%).',
      automatic: true, status: 'Active', startedAt: time,
    };
    return [boost, ...requests];
  }
  if (!required && active) {
    return requests.map(request => request.automatic && request.status === 'Active'
      ? { ...request, status: data.connected ? 'Completed' : 'Interrupted', finishedAt: time }
      : request);
  }
  return requests;
}

export function tick(data: Data, time = Date.now(), random = Math.random): Data {
  const boostUntil = data.boostUntil !== null && data.boostUntil > time && data.connected ? data.boostUntil : null;
  const manualReconciled = data.boostRequests.map(request => {
    if (request.automatic || request.status !== 'Active' || boostUntil !== null) return request;
    const expired = data.boostUntil !== null && data.boostUntil <= time;
    return { ...request, status: expired ? 'Completed' as const : 'Interrupted' as const, finishedAt: expired ? data.boostUntil! : time };
  });
  if (!data.connected) {
    // Keep the last known reading and environmental alerts until telemetry returns.
    const issues: Issue[] = ['offline', ...data.alerts.filter(a => a.resolvedAt === null && a.issue !== 'offline').map(a => a.issue)];
    return { ...data, clock: time, boostUntil, boostRequests: reconcileAutomaticBoost(manualReconciled, data, null, time), fanTarget: 0, history: retainHistory(data.history, time), alerts: reconcileAlerts(data.alerts, issues, time) };
  }
  const jitter = (base: number, spread: number) => Math.round((base + (random() - 0.5) * spread) * 10) / 10;
  const temperature = jitter(27.5, 1.4);
  const humidity = jitter(data.scenario === 'humidity' ? 88 : data.scenario === 'fan' ? 80 : 52, 5);
  const gas = jitter(data.scenario === 'gas' ? 84 : 25, 6);
  const issues: Issue[] = [];
  if (temperature >= data.settings.temperature) issues.push('temperature');
  if (humidity >= data.settings.humidity) issues.push('humidity');
  if (gas >= data.settings.gas) issues.push('gas');
  const automaticBoost = data.settings.automatic && gas >= data.settings.gas;
  const boostRequests = reconcileAutomaticBoost(manualReconciled, data, gas, time);
  const fanTarget = boostUntil || automaticBoost ? 2400 : data.scenario === 'fan' ? 1800 : data.settings.automatic && issues.length ? 1800 : 0;
  const rpm = data.scenario === 'fan' || fanTarget === 0 ? 0 : Math.round(jitter(fanTarget, 120));
  if (fanTarget > 0 && rpm === 0) issues.push('fan');
  const reading = { time, temperature, humidity, gas, rpm };
  return { ...data, clock: time, boostUntil, boostRequests, reading, fanTarget, history: retainHistory([...data.history, reading], time), alerts: reconcileAlerts(data.alerts, issues, time) };
}

export function setScenario(data: Data, scenario: Scenario, time = Date.now()): Data {
  return tick({ ...data, scenario, connected: scenario !== 'offline' }, time);
}
