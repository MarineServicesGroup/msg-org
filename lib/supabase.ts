import { createClient, SupabaseClient } from '@supabase/supabase-js';

let _client: SupabaseClient | null = null;

function getClient(): SupabaseClient {
  if (!_client) {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !key) throw new Error('Supabase env vars not set');
    _client = createClient(url, key);
  }
  return _client;
}

export async function getConfig<T>(key: string): Promise<T | null> {
  const { data, error } = await getClient()
    .from('config')
    .select('value')
    .eq('key', key)
    .single();
  if (error || !data) return null;
  return data.value as T;
}

export async function setConfig<T>(key: string, value: T): Promise<void> {
  await getClient()
    .from('config')
    .upsert({ key, value, updated_at: new Date().toISOString() });
}
