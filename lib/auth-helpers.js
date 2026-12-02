const SYNTHETIC_PHONE_DOMAIN = 'phone.agasobanuye.rw';

export const AUTH_COUNTRY_CODES = [
  { code: 'RW', dial: '+250', label: 'Rwanda (+250)', placeholder: '0789 690 247' },
  { code: 'US', dial: '+1', label: 'USA / Canada (+1)', placeholder: '415 555 0199' },
  { code: 'GB', dial: '+44', label: 'UK (+44)', placeholder: '7700 900077' },
  { code: 'BE', dial: '+32', label: 'Belgium (+32)', placeholder: '471 23 45 67' },
  { code: 'FR', dial: '+33', label: 'France (+33)', placeholder: '6 12 34 56 78' },
  { code: 'UG', dial: '+256', label: 'Uganda (+256)', placeholder: '772 123 456' },
  { code: 'KE', dial: '+254', label: 'Kenya (+254)', placeholder: '712 345 678' },
  { code: 'BI', dial: '+257', label: 'Burundi (+257)', placeholder: '79 123 456' },
  { code: 'CD', dial: '+243', label: 'DR Congo (+243)', placeholder: '812 345 678' },
  { code: 'DE', dial: '+49', label: 'Germany (+49)', placeholder: '151 23456789' },
];

export function applyDialCodeToPhone(rawValue, dialCode) {
  const dial = String(dialCode || '+250').trim();
  const current = String(rawValue || '').trim();
  if (!current) return `${dial} `;
  if (current.includes('@') || /[a-zA-Z]/.test(current)) return `${dial} `;

  let stripped = current.replace(/[\s\-().]/g, '');
  if (stripped.startsWith('00')) {
    stripped = '+' + stripped.slice(2);
  }

  // Strip known dial prefix if replacing country code
  const knownDials = AUTH_COUNTRY_CODES.map((c) => c.dial).sort((a, b) => b.length - a.length);
  for (const existing of knownDials) {
    if (stripped.startsWith(existing)) {
      stripped = stripped.slice(existing.length);
      break;
    }
  }

  if (stripped.startsWith('+')) {
    stripped = stripped.slice(1);
  }
  if (stripped.startsWith('0')) {
    stripped = stripped.slice(1);
  }

  return stripped ? `${dial}${stripped}` : `${dial} `;
}

export function isSyntheticPhoneEmail(email) {
  if (!email || typeof email !== 'string') return false;
  const lower = email.trim().toLowerCase();
  return (
    lower.endsWith(`@${SYNTHETIC_PHONE_DOMAIN}`) ||
    lower.endsWith('@phone.agasobanuye.local')
  );
}

export function normalizeAuthPhone(rawPhone) {
  if (rawPhone === null || rawPhone === undefined) {
    return { valid: false, e164: '', formatted: '', isRwanda: false, error: 'Phone number is required' };
  }

  let cleaned = String(rawPhone).trim();
  if (!cleaned) {
    return { valid: false, e164: '', formatted: '', isRwanda: false, error: 'Phone number is required' };
  }

  // Reject clearly non-phone strings (letters or @)
  if (/[a-zA-Z@]/.test(cleaned)) {
    return { valid: false, e164: '', formatted: '', isRwanda: false, error: 'Enter a valid phone number (digits only)' };
  }

  // Strip spaces, dashes, parentheses, dots
  cleaned = cleaned.replace(/[\s\-().]/g, '');

  // Convert 00 international dialing prefix to +
  if (cleaned.startsWith('00')) {
    cleaned = '+' + cleaned.slice(2);
  }

  // Normalize Rwanda local / semi-formatted numbers:
  // 078xxxxxxx, 079xxxxxxx, 072xxxxxxx, 073xxxxxxx (10 digits) -> +25078xxxxxxx
  if (/^07[2389]\d{7}$/.test(cleaned)) {
    cleaned = '+250' + cleaned.slice(1);
  } else if (/^7[2389]\d{7}$/.test(cleaned)) {
    // 9-digit local without leading 0
    cleaned = '+250' + cleaned;
  } else if (/^2507[2389]\d{7}$/.test(cleaned)) {
    cleaned = '+' + cleaned;
  } else if (!cleaned.startsWith('+')) {
    // If international digits without + (e.g. 14155550123 or 447700900123)
    cleaned = '+' + cleaned;
  }

  // Validate strict E.164 format (+ followed by 8 to 15 digits, country code not starting with 0)
  if (!/^\+[1-9]\d{7,14}$/.test(cleaned)) {
    return {
      valid: false,
      e164: '',
      formatted: '',
      isRwanda: false,
      error: 'Enter a valid phone number (e.g. 0789690247 or +1...)',
    };
  }

  const isRwanda = /^\+2507[2389]\d{7}$/.test(cleaned) || cleaned.startsWith('+250');
  const formatted = formatPhoneForDisplay(cleaned);

  return {
    valid: true,
    e164: cleaned,
    formatted,
    isRwanda,
  };
}

export function formatPhoneForDisplay(e164Phone) {
  if (!e164Phone) return '';
  const digits = String(e164Phone).replace(/[^\d+]/g, '');
  if (/^\+250\d{9}$/.test(digits)) {
    return `+250 ${digits.slice(4, 7)} ${digits.slice(7, 10)} ${digits.slice(10)}`;
  }
  return digits;
}

export function isValidAuthEmail(rawEmail) {
  if (rawEmail === null || rawEmail === undefined) {
    return { valid: false, email: '', error: 'Email is required' };
  }
  const email = String(rawEmail).trim().toLowerCase();
  if (!email) {
    return { valid: false, email: '', error: 'Email is required' };
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  if (!emailRegex.test(email) || email.length > 254) {
    return { valid: false, email: '', error: 'Enter a valid email address (e.g. name@gmail.com)' };
  }
  return { valid: true, email };
}

export function phoneToSyntheticEmail(e164Phone) {
  const digits = String(e164Phone || '').replace(/\D/g, '');
  if (!digits) return '';
  return `p${digits}@${SYNTHETIC_PHONE_DOMAIN}`;
}

export function parseAuthIdentifier(rawInput) {
  const trimmed = String(rawInput || '').trim();
  if (!trimmed) {
    return {
      kind: 'empty',
      valid: false,
      value: '',
      display: '',
      error: 'Enter your email address or phone number',
    };
  }

  // If it contains @ or letters (and isn't just whitespace/symbols), treat as email
  if (trimmed.includes('@') || /[a-zA-Z]/.test(trimmed)) {
    const emailRes = isValidAuthEmail(trimmed);
    return {
      kind: 'email',
      valid: emailRes.valid,
      value: emailRes.email,
      display: emailRes.email || trimmed,
      error: emailRes.error,
    };
  }

  const phoneRes = normalizeAuthPhone(trimmed);
  return {
    kind: 'phone',
    valid: phoneRes.valid,
    value: phoneRes.e164,
    display: phoneRes.formatted || trimmed,
    isRwanda: phoneRes.isRwanda,
    error: phoneRes.error,
  };
}

export function validateAuthSignupInput({ fullName = '', email = '', phone = '', password = '', confirmPassword } = {}) {
  const errors = {};
  const cleanName = String(fullName || '').trim().slice(0, 80);
  const rawEmail = String(email || '').trim();
  const rawPhone = String(phone || '').trim();

  if (!rawEmail && !rawPhone) {
    errors.contact = 'Provide at least a phone number or an email address';
  }

  let normalizedEmail = '';
  if (rawEmail) {
    const emailCheck = isValidAuthEmail(rawEmail);
    if (!emailCheck.valid) {
      errors.email = emailCheck.error;
    } else {
      normalizedEmail = emailCheck.email;
    }
  }

  let normalizedPhone = '';
  let formattedPhone = '';
  let isRwanda = false;
  if (rawPhone) {
    const phoneCheck = normalizeAuthPhone(rawPhone);
    if (!phoneCheck.valid) {
      errors.phone = phoneCheck.error;
    } else {
      normalizedPhone = phoneCheck.e164;
      formattedPhone = phoneCheck.formatted;
      isRwanda = phoneCheck.isRwanda;
    }
  }

  if (!password || String(password).length < 6) {
    errors.password = 'Password must be at least 6 characters';
  }

  if (confirmPassword !== undefined && password !== confirmPassword) {
    errors.confirmPassword = 'Passwords do not match';
  }

  const firstError =
    errors.contact || errors.phone || errors.email || errors.password || errors.confirmPassword || '';

  return {
    valid: Object.keys(errors).length === 0,
    error: firstError,
    errors,
    normalized: {
      fullName: cleanName,
      email: normalizedEmail,
      phone: normalizedPhone,
      formattedPhone,
      isRwanda,
      authEmail: normalizedEmail || (normalizedPhone ? phoneToSyntheticEmail(normalizedPhone) : ''),
    },
  };
}

export function getUserContactSummary(user) {
  if (!user) {
    return {
      displayName: '',
      email: '',
      phone: '',
      primaryContact: '',
    };
  }

  const meta = user.user_metadata || {};
  const rawEmail = user.email || meta.real_email || '';
  const realEmail = rawEmail && !isSyntheticPhoneEmail(rawEmail)
    ? rawEmail
    : meta.real_email && !isSyntheticPhoneEmail(meta.real_email)
      ? meta.real_email
      : '';

  const rawPhone = user.phone || meta.phone || meta.phone_number || '';
  const phoneCheck = rawPhone ? normalizeAuthPhone(rawPhone) : { valid: false, formatted: '', e164: '' };
  const phoneDisplay = phoneCheck.valid ? phoneCheck.formatted : rawPhone;
  const fullName = String(meta.full_name || user.name || '').trim();

  const primaryContact = realEmail || phoneDisplay || '';
  const displayName = fullName || phoneDisplay || realEmail || 'Member';

  return {
    displayName,
    email: realEmail,
    phone: phoneCheck.valid ? phoneCheck.e164 : rawPhone,
    phoneDisplay,
    primaryContact,
  };
}

export function getUserDisplayLabel(user) {
  return getUserContactSummary(user).displayName;
}

export function getPasswordStrength(password = '') {
  const pwd = String(password || '');
  if (!pwd) return { score: 0, label: 'Enter password', level: 'empty' };
  if (pwd.length < 6) return { score: 1, label: 'Too short (min 6)', level: 'weak' };

  let points = 1;
  if (pwd.length >= 8) points += 1;
  if (/[A-Z]/.test(pwd) && /[a-z]/.test(pwd)) points += 1;
  if (/\d/.test(pwd) || /[^a-zA-Z0-9]/.test(pwd)) points += 1;

  if (points <= 2) return { score: 2, label: 'Fair', level: 'fair' };
  if (points === 3) return { score: 3, label: 'Good', level: 'good' };
  return { score: 4, label: 'Strong', level: 'strong' };
}
