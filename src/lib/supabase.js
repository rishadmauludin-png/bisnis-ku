import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    !supabaseUrl.includes('your-project-id') &&
    !supabaseAnonKey.includes('your-supabase-anon-key')
);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true
      }
    })
  : null;

const OFFLINE_QUEUE_KEY = 'kasirhpp_offline_sync_queue';

export function getOfflineQueue() {
  try {
    const raw = localStorage.getItem(OFFLINE_QUEUE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function enqueueOfflineAction(action) {
  try {
    const queue = getOfflineQueue();
    queue.push({ ...action, queuedAt: new Date().toISOString() });
    localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(queue));
    return queue.length;
  } catch {
    return 0;
  }
}

export async function flushOfflineQueue() {
  if (!supabase || !navigator.onLine) return { synced: 0, remaining: getOfflineQueue().length };
  const rawQueue = getOfflineQueue();
  if (rawQueue.length === 0) return { synced: 0, remaining: 0 };

  // Deduplikasi antrean berdasarkan table + id agar tidak membanjiri server
  const dedupMap = new Map();
  for (const job of rawQueue) {
    const key = `${job.type}:${job.table}:${job.id || job.payload?.id || Math.random()}`;
    dedupMap.set(key, job);
  }
  const queue = Array.from(dedupMap.values());

  const failed = [];
  let synced = 0;

  for (const job of queue) {
    try {
      if (job.type === 'upsert') {
        const { error } = await supabase.from(job.table).upsert(job.payload);
        if (error) throw error;
      } else if (job.type === 'delete') {
        const { error } = await supabase.from(job.table).delete().eq('id', job.id);
        if (error) throw error;
      }
      synced += 1;
    } catch {
      failed.push(job);
    }
  }

  try {
    localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(failed));
  } catch {
    // ignore storage errors
  }

  return { synced, remaining: failed.length };
}
