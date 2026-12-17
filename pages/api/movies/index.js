import { supabaseAdmin } from '../../../lib/server/supabase-admin';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', ['GET']);
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const [moviesResult, comingSoonResult] = await Promise.all([
    supabaseAdmin
      .from('movies')
      .select('*')
      .eq('status', 'approved')
      .order('created_at', { ascending: false })
      .limit(200),
    supabaseAdmin
      .from('coming_soon')
      .select('*')
      .order('releaseDate', { ascending: true })
      .limit(50),
  ]);

  if (moviesResult.error) {
    return res.status(500).json({ error: moviesResult.error.message });
  }

  res.setHeader('Cache-Control', 'public, max-age=30, stale-while-revalidate=120');
  return res.status(200).json({
    movies: moviesResult.data || [],
    comingSoon: Array.isArray(comingSoonResult?.data) ? comingSoonResult.data : [],
  });
}
