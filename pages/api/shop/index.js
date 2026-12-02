import { supabaseAdmin } from '../../../lib/server/supabase-admin';
import { sanitizeShopSubmission } from '../../../lib/submission-security';

export default async function handler(req, res) {
  try {
    if (req.method === 'GET') {
      const { category } = req.query;
      let query = supabaseAdmin
        .from('shop')
        .select('*')
        .eq('status', 'active')
        .order('created_at', { ascending: false })
        .limit(50);

      if (category && category !== 'All') {
        query = query.eq('category', String(category).slice(0, 60));
      }

      const { data, error } = await query;
      if (error) return res.status(500).json({ error: error.message });
      return res.status(200).json({ items: data || [] });
    }

    if (req.method === 'POST') {
      const check = sanitizeShopSubmission(req.body || {});
      if (!check.ok) {
        return res.status(400).json({ error: check.error });
      }

      const { data, error } = await supabaseAdmin
        .from('shop')
        .insert([
          {
            ...check.data,
            status: 'active',
            created_at: new Date().toISOString(),
          },
        ])
        .select()
        .single();

      if (error) return res.status(500).json({ error: error.message });
      return res.status(200).json({ item: data });
    }

    res.setHeader('Allow', ['GET', 'POST']);
    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    return res.status(500).json({ error: err?.message || 'Internal error' });
  }
}
