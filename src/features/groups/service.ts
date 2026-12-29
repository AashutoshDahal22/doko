import type { QueryData } from '@supabase/supabase-js';

import { client } from '@/lib/supabase';

import { householdError } from './errors';
import { normalizeCode, validGroupId } from './validation';

function householdQuery() {
  return client().from('groups')
    .select('id,name,invite_code,group_members(user_id,role,joined_at)')
    .order('created_at', { ascending: false });
}

export type Household = QueryData<ReturnType<typeof householdQuery>>[number];
export type Member = Household['group_members'][number];

export async function saveHousehold(input: string, joining: boolean): Promise<string> {
  const request = joining
    ? client().rpc('join_group', { p_invite_code: normalizeCode(input) })
    : client().rpc('create_group', { p_name: input.trim() });
  // Navigation is blocked during a save, so bound the wait on a stalled connection.
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);
  try {
    const { data, error, status } = await request.abortSignal(controller.signal);
    if (error || !validGroupId(data)) {
      throw householdError(joining ? 'join' : 'create', status, error);
    }
    return data;
  } finally {
    clearTimeout(timeout);
  }
}

// Both tables are filtered by membership policies. Never accept a caller-supplied user ID.
export async function loadHouseholds(id?: string): Promise<Household[]> {
  if (id !== undefined && !validGroupId(id)) return [];
  let query = householdQuery();
  if (id) query = query.eq('id', id);
  const { data, error, status } = await query;
  if (error) throw householdError('load', status, error);
  return data;
}
