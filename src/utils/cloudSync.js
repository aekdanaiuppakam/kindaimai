import { supabase } from '../lib/supabase';
import { sanitizeAppState } from './storage';

const TABLE_NAME = 'user_budget_states';

/**
 * Fetches the authenticated user's synced state from Supabase.
 * Returns { found: boolean, state: AppState | null }.
 */
export async function fetchCloudState(userId) {
  if (!supabase || !userId) {
    return { found: false, state: null };
  }

  const { data, error } = await supabase
    .from(TABLE_NAME)
    .select('state, updated_at')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  if (!data || !data.state || Object.keys(data.state).length === 0) {
    return { found: false, state: null };
  }

  return {
    found: true,
    state: sanitizeAppState(data.state),
    updatedAt: data.updated_at
  };
}

/**
 * Upserts the user's complete budget state to Supabase.
 */
export async function upsertCloudState(userId, appState) {
  if (!supabase || !userId) return;

  const { error } = await supabase.from(TABLE_NAME).upsert(
    {
      user_id: userId,
      state: appState,
      updated_at: new Date().toISOString()
    },
    { onConflict: 'user_id' }
  );

  if (error) {
    throw error;
  }
}
