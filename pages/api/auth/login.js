import { supabase } from '../../../lib/supabase';
import { supabaseAdmin } from '../../../lib/server/supabase-admin';
import { store } from '../../../lib/memory-store';
import { verifyPassword } from '../../../lib/server/password-hash';
import {
  parseAuthIdentifier,
  phoneToSyntheticEmail,
  getUserContactSummary,
} from '../../../lib/auth-helpers';

const isUsingMockAuth =
  !process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY;

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { identifier, email, phone, password } = req.body || {};
  const rawIdentifier = identifier ?? email ?? phone ?? '';

  if (!rawIdentifier || !password) {
    return res.status(400).json({ error: 'Email or phone number and password are required' });
  }

  const parsed = parseAuthIdentifier(rawIdentifier);
  if (!parsed.valid) {
    return res.status(400).json({ error: parsed.error || 'Enter a valid email address or phone number' });
  }

  try {
    let resolvedEmail = parsed.kind === 'email' ? parsed.value : '';
    let resolvedPhone = parsed.kind === 'phone' ? parsed.value : '';

    // Lookup matching user for phone login (or mock user verification)
    const { data: listData } = await supabaseAdmin.auth.admin.listUsers();
    const users = listData?.users || [];

    const matchedUser = users.find((u) => {
      if (resolvedEmail && u.email && u.email.toLowerCase() === resolvedEmail) return true;
      if (resolvedPhone && (u.phone === resolvedPhone || u.user_metadata?.phone === resolvedPhone)) return true;
      return false;
    });

    if (isUsingMockAuth) {
      if (!matchedUser) {
        return res.status(401).json({
          error:
            parsed.kind === 'phone'
              ? 'No account found with this phone number. Please create an account first.'
              : 'No account found with this email address. Please create an account first.',
        });
      }

      const mockEntry = (store.authUsers || []).find((u) => u.id === matchedUser.id);
      if (mockEntry?.password_hash && !verifyPassword(password, mockEntry.password_hash)) {
        return res.status(401).json({ error: 'Incorrect password. Please try again.' });
      }
    }

    if (parsed.kind === 'phone') {
      if (matchedUser?.email) {
        resolvedEmail = matchedUser.email;
      } else {
        resolvedEmail = phoneToSyntheticEmail(resolvedPhone);
      }
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: resolvedEmail,
      password,
    });

    if (error || !data?.user) {
      return res.status(401).json({ error: error?.message || 'Invalid credentials' });
    }

    const contact = getUserContactSummary(data.user);

    return res.status(200).json({
      user: {
        ...data.user,
        phone: contact.phone,
        contact,
      },
      session: data.session,
    });
  } catch (err) {
    return res.status(500).json({ error: err?.message || 'Sign in failed' });
  }
}
