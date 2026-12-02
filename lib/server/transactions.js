import { supabaseAdmin } from './supabase-admin';
import { computeNextSubscriptionExpiry } from '../premium-content';

export function getVoteBoost(amount) {
  return Math.max(1, Math.floor(Number(amount || 0) / 50));
}

export async function completeTransaction(txRef, providerReference) {
  const { data: tx, error } = await supabaseAdmin
    .from('transactions')
    .select('*')
    .eq('tx_ref', txRef)
    .single();

  if (error || !tx) {
    return { error: 'Transaction not found', status: 404 };
  }

  if (tx.status === 'completed') {
    return { transaction: tx, alreadyCompleted: true };
  }

  if (tx.status !== 'pending') {
    return { error: `Transaction already ${tx.status}`, status: 400 };
  }

  const resolvedProviderRef =
    tx.manual_tx_id && (!providerReference || String(providerReference).startsWith('admin_'))
      ? tx.manual_tx_id
      : providerReference || tx.manual_tx_id || `completed_${txRef}`;

  const { data: completed, error: updateError } = await supabaseAdmin
    .from('transactions')
    .update({ status: 'completed', provider_reference: resolvedProviderRef })
    .eq('id', tx.id)
    .eq('status', 'pending')
    .select()
    .single();

  if (updateError) {
    // Webhook and polling may have raced to complete it - re-read current state.
    const { data: current } = await supabaseAdmin
      .from('transactions')
      .select('status')
      .eq('id', tx.id)
      .single();
    if (current?.status === 'completed') {
      return { transaction: { ...tx, status: 'completed' }, alreadyCompleted: true };
    }
    return { error: updateError.message, status: 500 };
  }

  const donorLabel = tx.payer_name || (tx.payment_method === 'momo_manual' ? 'MoMo 156833 Verified' : 'Payment Confirmed');

  if (tx.request_id) {
    const { data: request } = await supabaseAdmin
      .from('requests')
      .select('votes, donation_total')
      .eq('id', tx.request_id)
      .single();

    if (request) {
      await supabaseAdmin
        .from('requests')
        .update({
          votes: (request.votes || 0) + getVoteBoost(tx.amount),
          donation_total: (request.donation_total || 0) + tx.amount,
        })
        .eq('id', tx.request_id);

      await supabaseAdmin.from('donations').insert([{
        request_id: tx.request_id,
        donor_name: donorLabel,
        amount: tx.amount,
        phone_last4: tx.phone ? String(tx.phone).slice(-4) : null,
        confirmed: true,
      }]);
    }
  }

  if (tx.game_id) {
    const gameShare = Math.floor(Math.max(0, Number(tx.amount) || 0) * 0.7);
    const { data: game } = await supabaseAdmin
      .from('games')
      .select('uploader_earnings')
      .eq('id', tx.game_id)
      .maybeSingle();

    if (game) {
      await supabaseAdmin
        .from('games')
        .update({ uploader_earnings: (game.uploader_earnings || 0) + gameShare })
        .eq('id', tx.game_id);
    }

    if (tx.user_id) {
      await supabaseAdmin
        .from('premium_access_requests')
        .upsert([{
          user_id: tx.user_id,
          game_id: tx.game_id,
          status: 'approved',
        }], { onConflict: 'user_id,game_id' });
    }
  }

  if (tx.movie_id) {
    const uploaderShare = Math.floor(Math.max(0, Number(tx.amount) || 0) * 0.5);
    const { data: movie } = await supabaseAdmin
      .from('movies')
      .select('uploader_earnings')
      .eq('id', tx.movie_id)
      .single();
    if (movie) {
      await supabaseAdmin
        .from('movies')
        .update({ uploader_earnings: (movie.uploader_earnings || 0) + uploaderShare })
        .eq('id', tx.movie_id);
    }
    await supabaseAdmin.from('donations').insert([{
      movie_id: tx.movie_id,
      donor_name: donorLabel,
      amount: tx.amount,
      phone_last4: tx.phone ? String(tx.phone).slice(-4) : null,
      confirmed: true,
    }]);
  }

  if (!tx.request_id && !tx.game_id && !tx.movie_id) {
    await supabaseAdmin.from('donations').insert([{
      donor_name: donorLabel,
      amount: tx.amount,
      phone_last4: tx.phone ? String(tx.phone).slice(-4) : null,
      confirmed: true,
    }]);
  }

  if (tx.user_id) {
    const { data: subs, error: subsError } = await supabaseAdmin
      .from('subscriptions')
      .select('*')
      .eq('tx_ref', txRef)
      .eq('status', 'pending');
    if (!subsError && subs && subs.length > 0) {
      const { data: existingSubs } = await supabaseAdmin
        .from('subscriptions')
        .select('id, status, expires_at')
        .eq('user_id', tx.user_id)
        .eq('status', 'active');

      const runningActive = Array.isArray(existingSubs) ? [...existingSubs] : [];
      for (const sub of subs) {
        const nextExpiryIso = computeNextSubscriptionExpiry({
          existingSubscriptions: runningActive,
          months: sub.months || 1,
        });
        await supabaseAdmin
          .from('subscriptions')
          .update({
            status: 'active',
            approved_at: new Date().toISOString(),
            expires_at: nextExpiryIso,
          })
          .eq('id', sub.id)
          .eq('status', 'pending');
        runningActive.push({ id: sub.id, status: 'active', expires_at: nextExpiryIso });
      }
    }
  }

  return { transaction: completed };
}
