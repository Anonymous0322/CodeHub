import { createClient, SupabaseClient } from '@supabase/supabase-js';

let adminClient: SupabaseClient | null = null;

export function getServiceRoleClient(): SupabaseClient {
  if (adminClient) return adminClient;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceRoleKey) {
    throw new Error('Supabase server credentials are not configured (NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY).');
  }
  adminClient = createClient(url, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  return adminClient;
}

export async function requireAdministrator(request: Request) {
  const authorization = request.headers.get('authorization');
  const token = authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) {
    return { error: 'Authentication required. Please sign in and try again.', status: 401 } as const;
  }

  const supabase = getServiceRoleClient();
  const { data: userData, error: authError } = await supabase.auth.getUser(token);
  if (authError || !userData.user) {
    return { error: 'Session expired or invalid. Please sign in again.', status: 401 } as const;
  }

  const { data: profile, error } = await supabase
    .from('profiles')
    .select('role,status')
    .eq('id', userData.user.id)
    .maybeSingle();

  if (error) throw error;
  if (!profile || profile.status !== 'active' || (profile.role !== 'creator' && profile.role !== 'admin')) {
    return { error: 'Administrator access is required for this action.', status: 403 } as const;
  }

  return { userId: userData.user.id, role: profile.role as 'creator' | 'admin' } as const;
}
