import { Project, HvacEquipment } from '../types';

export interface QueuedEquipmentUpdate {
  id: string;
  timestamp: number;
  projectId: string;
  projectName: string;
  actionType: 'UPDATE_EQUIPMENT_LIST' | 'UPDATE_EQUIPMENT_STATUS' | 'ADD_EQUIPMENT';
  equipmentTag?: string;
  description: string;
  payload: any; // Updated Project object or equipment array
  status: 'PENDING' | 'SYNCING' | 'FAILED';
  errorMsg?: string;
  retryCount: number;
}

const STORAGE_KEY = 'daikin_offline_equipment_queue';

export function getQueuedUpdates(): QueuedEquipmentUpdate[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    console.error('Failed to read offline queue from localStorage', e);
    return [];
  }
}

export function saveQueuedUpdates(queue: QueuedEquipmentUpdate[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(queue));
  } catch (e) {
    console.error('Failed to save offline queue to localStorage', e);
  }
}

export function enqueueEquipmentUpdate(
  update: Omit<QueuedEquipmentUpdate, 'id' | 'timestamp' | 'status' | 'retryCount'>
): QueuedEquipmentUpdate {
  const currentQueue = getQueuedUpdates();
  const newItem: QueuedEquipmentUpdate = {
    ...update,
    id: `sync-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    timestamp: Date.now(),
    status: 'PENDING',
    retryCount: 0,
  };

  const updatedQueue = [newItem, ...currentQueue];
  saveQueuedUpdates(updatedQueue);
  return newItem;
}

export function removeQueuedUpdate(id: string): void {
  const currentQueue = getQueuedUpdates();
  const updated = currentQueue.filter((item) => item.id !== id);
  saveQueuedUpdates(updated);
}

export function clearQueuedUpdates(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (e) {
    console.error('Failed to clear offline queue', e);
  }
}

export async function processSyncQueue(
  userEmail: string,
  onProjectSynced?: (updatedProject: Project) => void
): Promise<{ successCount: number; failureCount: number }> {
  const queue = getQueuedUpdates();
  if (queue.length === 0) return { successCount: 0, failureCount: 0 };

  let successCount = 0;
  let failureCount = 0;
  const remainingQueue: QueuedEquipmentUpdate[] = [];

  for (const item of queue) {
    try {
      // Mark as syncing in memory
      item.status = 'SYNCING';

      const res = await fetch(`/api/projects/${item.projectId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-user-email': userEmail,
        },
        body: JSON.stringify(item.payload),
      });

      if (res.ok) {
        const data = await res.json();
        successCount++;
        if (onProjectSynced && data.project) {
          onProjectSynced(data.project);
        }
      } else {
        const errData = await res.json().catch(() => ({ error: 'Server error' }));
        item.status = 'FAILED';
        item.errorMsg = errData.error || `HTTP ${res.status}`;
        item.retryCount += 1;
        failureCount++;
        remainingQueue.push(item);
      }
    } catch (err: any) {
      item.status = 'FAILED';
      item.errorMsg = err.message || 'Network fetch failed';
      item.retryCount += 1;
      failureCount++;
      remainingQueue.push(item);
    }
  }

  saveQueuedUpdates(remainingQueue);
  return { successCount, failureCount };
}
