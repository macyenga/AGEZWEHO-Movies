import { supabase } from '../../../lib/supabase';
import { supabaseAdmin } from '../../../lib/server/supabase-admin';
import { store } from '../../../lib/memory-store';
import { hashPassword } from '../../../lib/server/password-hash';
import {
  validateAuthSignupInput,
  getUserContactSummary,
} from '../../../lib/auth-helpers';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { name, fullName, email, phone, password } = req.body || {};
  const validation = validateAuthSignupInput({
    fullName: fullName ?? name ?? '',
    email: email ?? '',
    phone: phone ?? '',
    password: password ?? '',
  });

  if (!validation.valid) {
    return res.status(400).json({
      error: validation.error,
      errors: validation.errors,
    });
  }

  const { normalized } = validation;

  try {
    // Check existing phone or email to give clear conflict feedback
    const { data: listData } = await supabaseAdmin.auth.admin.listUsers();
    const existingUsers = listData?.users || [];
    const conflict = existingUsers.find((u) => {
      if (normalized.email && u.email && u.email.toLowerCase() === normalized.email) {
        return true;
      }
      if (normalized.phone && (u.phone === normalized.phone || u.user_metadata?.phone === normalized.phone)) {
        return true;
      }
      return false;
    });

    if (conflict) {
      return res.status(409).json({
        error: 'An account with this phone number or email already exists. Try signing in instead.',
      });
    }

    const createPayload = {
      email: normalized.authEmail,
      password,
      email_confirm: true,
      user_metadata: {
        full_name: normalized.fullName,
        phone: normalized.phone || null,
        real_email: normalized.email || null,
      },
    };
    if (normalized.phone) {
      createPayload.phone = normalized.phone;
      createPayload.phone_confirm = true;
    }

    const { data: created, error: createError } = await supabaseAdmin.auth.admin.createUser(createPayload);
    if (createError || !created?.user) {
      return res.status(400).json({ error: createError?.message || 'Could not create account' });
    }

    // Store salted scrypt hash in mock store when using in-memory preview fallback
    const mockEntry = (store.authUsers || []).find((u) => u.id === created.user.id);
    if (mockEntry) {
      mockEntry.password_hash = hashPassword(password);
    }

    // Auto-sign in immediately so user does not have to re-type credentials
    const { data: signedIn } = await supabase.auth.signInWithPassword({
      email: normalized.authEmail,
      password,
    });

    const resolvedUser = signedIn?.user || created.user;
    const contact = getUserContactSummary(resolvedUser);

    return res.status(200).json({
      user: {
        ...resolvedUser,
        name: contact.displayName,
        phone: contact.phone,
        contact,
      },
      session: signedIn?.session || null,
    });
  } catch (err) {
    return res.status(500).json({ error: err?.message || 'Signup failed' });
  }
}
