import { getOpenSyncStatus, syncOpenSources } from '../../../lib/server/open-sync';
import { supabaseAdmin } from '../../../lib/server/supabase-admin';

async function checkOptionalAdmin(req) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!token) return false;
    const { data, error } = await supabaseAdmin.auth.getUser(token);
    if (error || !data?.user?.id) return false;
    const { data: admin } = await supabaseAdmin
      .from('admins')
      .select('id')
      .eq('user_id', data.user.id)
      .maybeSingle();
    const adminEmail = process.env.ADMIN_EMAIL;
    return Boolean(admin || (adminEmail && data.user.email === adminEmail));
  } catch {
    return false;
  }
}

export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'POST') {
    res.setHeader('Allow', ['GET', 'POST']);
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const scopeParam = typeof req.query.scope === 'string' ? req.query.scope.trim() : 'all';
  const validScopes = new Set(['all', 'news', 'live', 'subtitles']);
  const scope = validScopes.has(scopeParam) ? scopeParam : 'all';

  if (req.method === 'GET') {
    if (req.query.statusOnly === '1') {
      return res.status(200).json(getOpenSyncStatus());
    }
    const result = await syncOpenSources({ scope });
    res.setHeader('Cache-Control', 'no-store, max-age=0');
    return res.status(200).json(result);
  }

  const cronSecret = process.env.OPEN_SYNC_CRON_SECRET || process.env.CRON_SECRET || '';
  const authHeader = req.headers.authorization || '';
  const hasCronAuth = Boolean(cronSecret && authHeader === `Bearer ${cronSecret}`);
  const hasAdminAuth = await checkOptionalAdmin(req);
  const bypassCooldown = Boolean(hasCronAuth || hasAdminAuth);

  const force = req.query.force === '1' || req.body?.force === true || req.method === 'POST';
  const result = await syncOpenSources({
    scope,
    force,
    bypassCooldown,
  });

  res.setHeader('Cache-Control', 'no-store, max-age=0');
  return res.status(200).json(result);
}
