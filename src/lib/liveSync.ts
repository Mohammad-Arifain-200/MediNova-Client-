import { useEffect, useRef } from 'react';
import { resolveApiUrl } from './api';

export type LiveSyncTopic =
  | 'doctors'
  | 'departments'
  | 'appointments'
  | 'slots'
  | 'payments'
  | 'applications'
  | 'tickets'
  | 'prescriptions'
  | 'users'
  | 'vitals'
  | 'whatsapp'
  | 'all';

type ListenerEntry = {
  topics: Set<string>;
  cb: () => void;
};

let sharedSource: EventSource | null = null;
let hasConnectedOnce = false;
let wasDisconnected = false;
let reconnectTimer: number | null = null;
const listeners = new Set<ListenerEntry>();

function notifyTopics(incoming: string[]) {
  const isAll = incoming.includes('all');
  for (const entry of listeners) {
    if (isAll || entry.topics.has('all') || incoming.some((t) => entry.topics.has(t))) {
      try {
        entry.cb();
      } catch {
        // Ignore individual listener errors so other portals still sync
      }
    }
  }
}

function ensureSharedSource() {
  if (sharedSource || typeof EventSource === 'undefined') return;
  const source = new EventSource(resolveApiUrl('/api/events'), { withCredentials: true });
  sharedSource = source;

  source.addEventListener('connected', () => {
    if (hasConnectedOnce && wasDisconnected) {
      // Re-sync every mounted view after a network drop or server restart
      notifyTopics(['all']);
    }
    hasConnectedOnce = true;
    wasDisconnected = false;
  });

  source.addEventListener('sync', (event: MessageEvent) => {
    try {
      const data = JSON.parse(event.data) as { topics?: string[] };
      const incoming = Array.isArray(data.topics) && data.topics.length > 0 ? data.topics : ['all'];
      notifyTopics(incoming);
    } catch {
      notifyTopics(['all']);
    }
  });

  source.onerror = () => {
    wasDisconnected = true;
    // Let browser auto-reconnect, but if permanently closed reopen gracefully
    if (source.readyState === EventSource.CLOSED && listeners.size > 0 && reconnectTimer === null) {
      sharedSource = null;
      reconnectTimer = window.setTimeout(() => {
        reconnectTimer = null;
        if (listeners.size > 0) ensureSharedSource();
      }, 3000);
    }
  };
}

let pollTimer: number | null = null;
let visibilityAttached = false;

function handleVisibilityChange() {
  if (document.visibilityState === 'visible' && listeners.size > 0) {
    notifyTopics(['all']);
  }
}

function ensurePollingFallback() {
  if (typeof window === 'undefined') return;
  if (!visibilityAttached) {
    document.addEventListener('visibilitychange', handleVisibilityChange);
    visibilityAttached = true;
  }
  if (pollTimer === null) {
    pollTimer = window.setInterval(() => {
      if (document.visibilityState === 'visible' && listeners.size > 0) {
        notifyTopics(['all']);
      }
    }, 10_000);
  }
}

function releaseSharedSourceIfIdle() {
  if (listeners.size > 0) return;
  if (reconnectTimer !== null) {
    window.clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }
  if (pollTimer !== null) {
    window.clearInterval(pollTimer);
    pollTimer = null;
  }
  if (visibilityAttached) {
    document.removeEventListener('visibilitychange', handleVisibilityChange);
    visibilityAttached = false;
  }
  if (sharedSource) {
    sharedSource.close();
    sharedSource = null;
    hasConnectedOnce = false;
    wasDisconnected = false;
  }
}

export function useLiveSync(topics: LiveSyncTopic[], onChange: () => void) {
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const key = topics.join(',');

  useEffect(() => {
    if (typeof EventSource === 'undefined') return;
    const entry: ListenerEntry = {
      topics: new Set(key.split(',').filter(Boolean)),
      cb: () => onChangeRef.current(),
    };
    listeners.add(entry);
    ensureSharedSource();
    ensurePollingFallback();

    return () => {
      listeners.delete(entry);
      releaseSharedSourceIfIdle();
    };
  }, [key]);
}
