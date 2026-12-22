import { supabaseAdmin } from '../../../lib/server/supabase-admin';
import { requireAdmin } from '../../../lib/server/admin-auth';
import { rawSlugify, slugifyInterpreterName } from '../../../lib/interpreters';

export default async function handler(req, res) {
  if (!(await requireAdmin(req, res))) return;

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { action, fromNames, toName } = req.body || {};
  if (action !== 'rename') {
    return res.status(400).json({ error: 'Invalid action' });
  }

  const cleanTo = String(toName || '').trim().slice(0, 80);
  if (!cleanTo) {
    return res.status(400).json({ error: 'Target interpreter name is required' });
  }

  const sourceList = Array.isArray(fromNames) ? fromNames : [];
  const sourceKeys = new Set(
    sourceList.map((n) => String(n || '').trim().toLowerCase()).filter(Boolean)
  );
  const sourceSlugs = new Set(
    sourceList.map((n) => rawSlugify(n)).filter(Boolean)
  );

  if (sourceKeys.size === 0 && sourceSlugs.size === 0) {
    return res.status(400).json({ error: 'At least one source interpreter name is required' });
  }

  const { data: rows, error: fetchError } = await supabaseAdmin
    .from('movies')
    .select('id, uploaded_by');

  if (fetchError) {
    return res.status(500).json({ error: fetchError.message });
  }

  const matchingIds = (rows || [])
    .filter((row) => {
      const val = String(row.uploaded_by || '').trim();
      if (!val) return false;
      return sourceKeys.has(val.toLowerCase()) || sourceSlugs.has(rawSlugify(val));
    })
    .map((row) => row.id);

  if (matchingIds.length === 0) {
    return res.status(200).json({
      success: true,
      updatedCount: 0,
      toName: cleanTo,
      slug: slugifyInterpreterName(cleanTo),
    });
  }

  const { error: updateError } = await supabaseAdmin
    .from('movies')
    .update({ uploaded_by: cleanTo })
    .in('id', matchingIds);

  if (updateError) {
    return res.status(500).json({ error: updateError.message });
  }

  return res.status(200).json({
    success: true,
    updatedCount: matchingIds.length,
    toName: cleanTo,
    slug: slugifyInterpreterName(cleanTo),
  });
}
