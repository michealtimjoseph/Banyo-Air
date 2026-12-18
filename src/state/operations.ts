import { id, tick, type Account, type BoostRequest, type Data, type Maintenance, type Role } from './simulation';

type Result = Data | string;

function actor(data: Data): Account | undefined {
  return data.accounts.find(account => account.id === data.session);
}

export function requestBoost(data: Data, reason: string, time = Date.now()): Result {
  const account = actor(data);
  if (account?.role !== 'maintenance') return 'Only maintenance personnel can request a boost.';
  if (!data.connected) return 'Connect the device before requesting a boost.';
  if (data.boostUntil !== null || data.boostRequests.some(request => request.status === 'Pending')) return 'A ventilation boost or request is already in progress.';
  const description = reason.trim();
  if (!description) return 'Enter a reason for requesting ventilation.';
  const request: BoostRequest = {
    id: id(), requesterId: account.id, requesterName: account.name, reason: description,
    minutes: data.settings.boostMinutes, requestedAt: time, status: 'Pending',
  };
  return { ...data, boostRequests: [request, ...data.boostRequests] };
}

export function startBoost(data: Data, time = Date.now()): Result {
  const account = actor(data);
  if (account?.role !== 'administrator') return 'Administrator access is required to start a boost.';
  if (!data.connected) return 'Connect the device before starting a boost.';
  if (data.boostUntil !== null) return 'A boost is already active.';
  if (data.boostRequests.some(request => request.status === 'Pending')) return 'Review the pending maintenance request first.';
  const minutes = data.settings.boostMinutes;
  const boost: BoostRequest = {
    id: id(), requesterId: account.id, requesterName: account.name,
    reason: 'Manual ventilation boost', minutes, requestedAt: time,
    initiatedDirectly: true, status: 'Active', startedAt: time,
  };
  return tick({ ...data, boostRequests: [boost, ...data.boostRequests], boostUntil: time + minutes * 60000 }, time);
}

export function decideBoost(data: Data, requestId: string, approve: boolean, time = Date.now()): Result {
  const account = actor(data);
  if (account?.role !== 'administrator') return 'Administrator approval is required.';
  const request = data.boostRequests.find(item => item.id === requestId);
  if (request?.status !== 'Pending' || request.automatic || request.minutes === null) return 'This request has already been processed.';
  if (approve && (!data.connected || data.boostUntil !== null)) return 'The device must be connected and have no active boost.';
  const updated: BoostRequest = {
    ...request, status: approve ? 'Active' : 'Rejected',
    decidedBy: account.name, decidedAt: time, ...(approve ? { startedAt: time } : {}),
  };
  const next = { ...data, boostRequests: data.boostRequests.map(item => item.id === requestId ? updated : item) };
  return approve ? tick({ ...next, boostUntil: time + request.minutes * 60000 }, time) : next;
}

export function cancelBoost(data: Data, requestId?: string, time = Date.now()): Result {
  const account = actor(data);
  if (!account) return 'Sign in to cancel ventilation.';
  const request = data.boostRequests.find(item => item.id === requestId);
  if (!request) {
    if (requestId || data.boostUntil === null || data.boostRequests.some(item => !item.automatic && item.status === 'Active')) return 'This request is no longer active.';
    if (account.role !== 'administrator') return 'Administrator access is required to stop an active boost.';
    return tick({ ...data, boostUntil: null }, time);
  }
  if (request.automatic) return 'Automatic boosts follow the configured odor threshold.';
  if (request.status === 'Active' && account.role !== 'administrator') return 'Administrator access is required to stop an active boost.';
  if (account.role !== 'administrator' && request.requesterId !== account.id) return 'Only the requester or an administrator can cancel this request.';
  if (request.status !== 'Pending' && request.status !== 'Active') return 'This request is no longer active.';
  const updated: BoostRequest = { ...request, status: 'Cancelled', finishedAt: time };
  const next = { ...data, boostRequests: data.boostRequests.map(item => item.id === requestId ? updated : item) };
  return request.status === 'Active' ? tick({ ...next, boostUntil: null }, time) : next;
}

export function deleteBoostHistory(data: Data, requestId: string): Result {
  if (actor(data)?.role !== 'administrator') return 'Administrator access is required to delete boost history.';
  const request = data.boostRequests.find(item => item.id === requestId);
  if (!request) return 'This boost record no longer exists.';
  if (request.status === 'Pending' || request.status === 'Active') return 'Finish or cancel the boost before deleting its history.';
  return { ...data, boostRequests: data.boostRequests.filter(item => item.id !== requestId) };
}

export function deleteAlert(data: Data, alertId: string): Result {
  if (!actor(data)) return 'Sign in to delete alert history.';
  const alert = data.alerts.find(item => item.id === alertId);
  if (!alert) return 'This alert no longer exists.';
  if (alert.resolvedAt === null) return 'Resolve the active condition before deleting its alert.';
  return { ...data, alerts: data.alerts.filter(item => item.id !== alertId) };
}

export function requestInspection(data: Data, title: string, description: string, alertId?: string, time = Date.now()): Result {
  const account = actor(data);
  if (account?.role !== 'administrator') return 'Administrator access is required.';
  if (!title.trim() || !description.trim()) return 'Enter the inspection title and reason.';
  if (alertId && data.maintenance.some(record => record.inspection?.alertId === alertId && record.status !== 'Completed')) return 'An open inspection request already exists for this alert.';
  const record: Maintenance = {
    id: id(), title: title.trim(), notes: '', status: 'Pending', updatedAt: time, assignedTo: '',
    inspection: { requestedBy: account.name, requestedAt: time, description: description.trim(), alertId },
  };
  return { ...data, maintenance: [record, ...data.maintenance] };
}

export function acknowledgeInspection(data: Data, recordId: string, time = Date.now()): Result {
  const account = actor(data);
  if (account?.role !== 'maintenance') return 'Maintenance personnel access is required.';
  const record = data.maintenance.find(item => item.id === recordId);
  if (!record?.inspection || record.status !== 'Pending') return 'This inspection is no longer pending.';
  const updated: Maintenance = {
    ...record, status: 'In progress', assignedTo: account.name, updatedAt: time,
    inspection: { ...record.inspection, acknowledgedBy: account.name, acknowledgedAt: time },
  };
  return { ...data, maintenance: data.maintenance.map(item => item.id === recordId ? updated : item) };
}

export function closeInspection(data: Data, recordId: string, time = Date.now()): Result {
  const account = actor(data);
  if (account?.role !== 'maintenance') return 'Maintenance personnel access is required.';
  const record = data.maintenance.find(item => item.id === recordId);
  if (!record?.inspection || record.status !== 'In progress') return 'Acknowledge the inspection before closing it.';
  if (!record.notes.trim()) return 'Record the maintenance actions before closing the inspection.';
  const updated: Maintenance = {
    ...record, status: 'Completed', updatedAt: time,
    inspection: { ...record.inspection, closedBy: account.name, closedAt: time },
  };
  return { ...data, maintenance: data.maintenance.map(item => item.id === recordId ? updated : item) };
}

export function saveMaintenance(data: Data, record: Maintenance, time = Date.now()): Result {
  const account = actor(data);
  if (account?.role !== 'maintenance') return 'Maintenance personnel access is required.';
  const existing = data.maintenance.find(item => item.id === record.id);
  if (record.id && !existing) return 'This record no longer exists.';
  if (existing?.inspection) {
    if (existing.status !== 'In progress') return 'Acknowledge the inspection before recording actions. Closed inspections are read-only.';
    if (!record.notes.trim()) return 'Describe the maintenance actions performed.';
    const updated: Maintenance = {
      ...existing, notes: record.notes.trim(), updatedAt: time,
      inspection: { ...existing.inspection, actionsRecordedBy: account.name, actionsRecordedAt: time },
    };
    return { ...data, maintenance: data.maintenance.map(item => item.id === updated.id ? updated : item) };
  }
  if (!record.title.trim() || !record.assignedTo.trim()) return 'Enter a task title and assigned personnel.';
  const updated: Maintenance = {
    id: record.id || id(), title: record.title.trim(), notes: record.notes.trim(),
    status: record.status, assignedTo: record.assignedTo.trim(), updatedAt: time,
  };
  return { ...data, maintenance: existing ? data.maintenance.map(item => item.id === updated.id ? updated : item) : [updated, ...data.maintenance] };
}

export function canDeleteMaintenance(record: Maintenance, role: Role | undefined): boolean {
  if (role === 'administrator') return true;
  return role === 'maintenance' && (!record.inspection || record.status === 'Completed');
}

export function deleteMaintenance(data: Data, recordId: string): Result {
  const record = data.maintenance.find(item => item.id === recordId);
  if (!record) return 'This maintenance record no longer exists.';
  if (!canDeleteMaintenance(record, actor(data)?.role)) return 'An administrator can remove open inspection requests. Maintenance personnel can delete completed inspections and service records.';
  return { ...data, maintenance: data.maintenance.filter(item => item.id !== recordId) };
}
