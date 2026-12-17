import { supabaseAdmin } from '../../../lib/server/supabase-admin';
import { getRequestUser } from '../../../lib/server/premium-access';
import { sanitizeNewsSubmission } from '../../../lib/submission-security';
import { ensureOpenSourcesSynced } from '../../../lib/server/open-sync';

export default async function handler(req, res) {
  try {
    if (req.method === 'GET') {
      const force = req.query.refresh === '1';
      await ensureOpenSourcesSynced({
        scope: 'news',
        force,
        maxWaitMs: 2500,
      });

      const { data, error } = await supabaseAdmin
        .from('news')
        .select('*')
        .eq('status', 'approved')
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) return res.status(500).json({ error: error.message });
      return res.status(200).json({ news: data || [] });
    }

    if (req.method === 'POST') {
      const authUser = await getRequestUser(req);
      const check = sanitizeNewsSubmission(req.body || {}, authUser);
      if (!check.ok) {
        return res.status(400).json({ error: check.error });
      }

      const { data, error } = await supabaseAdmin
        .from('news')
        .insert([
          {
            ...check.data,
            status: 'approved',
            likes: 0,
            comments_count: 0,
            created_at: new Date().toISOString(),
          },
        ])
        .select()
        .single();

      if (error) return res.status(500).json({ error: error.message });
      return res.status(200).json({ news: data });
    }

    res.setHeader('Allow', ['GET', 'POST']);
    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    return res.status(500).json({ error: err?.message || 'Internal error' });
  }
}
