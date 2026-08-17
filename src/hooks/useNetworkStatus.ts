import { useState, useEffect, useCallback } from 'react';
import {
  QueuedEquipmentUpdate,
  getQueuedUpdates,
  processSyncQueue,
  clearQueuedUpdates,
  removeQueuedUpdate,
} from '../utils/offlineSyncManager';
import { Project } from '../types';

export function useNetworkStatus(
  userEmail?: string,
  onProjectSynced?: (project: Project) => void
) {
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [isServerReachable, setIsServerReachable] = useState<boolean>(true);
  const [queuedUpdates, setQueuedUpdates] = useState<QueuedEquipmentUpdate[]>([]);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [lastSyncTime, setLastSyncTime] = useState<Date | null>(null);
  const [syncStatusMsg, setSyncStatusMsg] = useState<string | null>(null);

  // Refresh queue list from local storage
  const refreshQueue = useCallback(() => {
    setQueuedUpdates(getQueuedUpdates());
  }, []);

  // Heartbeat server health check
  const checkServerHealth = useCallback(async () => {
    if (!navigator.onLine) {
      setIsOnline(false);
      setIsServerReachable(false);
      return;
    }
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 4000);
      const res = await fetch('/api/health', { signal: controller.signal });
      clearTimeout(timeoutId);
      if (res.ok) {
        setIsOnline(true);
        setIsServerReachable(true);
      } else {
        setIsServerReachable(false);
      }
    } catch (e) {
      // Fetch error means connection is lost or server unreachable
      setIsServerReachable(false);
    }
  }, []);

  // Trigger Sync Queue
  const triggerSync = useCallback(async () => {
    if (!userEmail) return;
    const currentQueue = getQueuedUpdates();
    if (currentQueue.length === 0) {
      setSyncStatusMsg('Sync Queue is clean. No offline updates pending.');
      return;
    }

    setIsSyncing(true);
    setSyncStatusMsg(`Synchronizing ${currentQueue.length} queued offline updates...`);

    const result = await processSyncQueue(userEmail, onProjectSynced);
    setLastSyncTime(new Date());
    refreshQueue();
    setIsSyncing(false);

    if (result.failureCount === 0) {
      setSyncStatusMsg(`Successfully synchronized all ${result.successCount} updates!`);
    } else {
      setSyncStatusMsg(
        `Synced ${result.successCount} update(s). ${result.failureCount} update(s) failed and remain queued.`
      );
    }

    setTimeout(() => {
      setSyncStatusMsg(null);
    }, 5000);
  }, [userEmail, onProjectSynced, refreshQueue]);

  // Window event listeners
  useEffect(() => {
    refreshQueue();

    const handleOnline = () => {
      setIsOnline(true);
      checkServerHealth();
      // Auto-trigger sync on reconnect if updates are queued
      const queue = getQueuedUpdates();
      if (queue.length > 0 && userEmail) {
        triggerSync();
      }
    };

    const handleOffline = () => {
      setIsOnline(false);
      setIsServerReachable(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Initial health check & periodic polling every 12 seconds
    checkServerHealth();
    const interval = setInterval(() => {
      checkServerHealth();
      refreshQueue();
    }, 12000);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      clearInterval(interval);
    };
  }, [checkServerHealth, refreshQueue, triggerSync, userEmail]);

  const handleClearQueue = useCallback(() => {
    clearQueuedUpdates();
    refreshQueue();
    setSyncStatusMsg('Local offline sync queue cleared.');
  }, [refreshQueue]);

  const handleRemoveSingleItem = useCallback((id: string) => {
    removeQueuedUpdate(id);
    refreshQueue();
  }, [refreshQueue]);

  return {
    isOnline: isOnline && isServerReachable,
    isNetworkDisconnected: !isOnline || !isServerReachable,
    queuedUpdates,
    queuedCount: queuedUpdates.length,
    isSyncing,
    lastSyncTime,
    syncStatusMsg,
    refreshQueue,
    triggerSync,
    handleClearQueue,
    handleRemoveSingleItem,
  };
}
