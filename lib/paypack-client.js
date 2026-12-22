// Client & server-safe pure helpers for Paypack Rwanda payments and WhatsApp confirmation

export const PAYPACK_CLIENT_CONFIG = {
  merchantCode: (process.env.NEXT_PUBLIC_MOMO_MERCHANT_CODE || '156833').replace(/\D/g, '') || '156833',
  merchantName: process.env.NEXT_PUBLIC_PAYPACK_MERCHANT_NAME || 'Iradukunda Didier',
  momoPhone: (process.env.NEXT_PUBLIC_MOMO_PHONE || '').replace(/\D/g, ''),
  whatsappLink: (process.env.NEXT_PUBLIC_WHATSAPP_LINK || '').trim(),
  whatsappNumber: (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || '').replace(/\D/g, ''),
};

export const MOMO_VIRTUAL_CARD_CONFIG = {
  ussdCode: '*182*2*6#',
  network: 'Mastercard',
};

export function formatRwf(amount) {
  const num = Number(amount);
  if (!Number.isFinite(num) || num <= 0) return '0 RWF';
  return `${Math.round(num).toLocaleString()} RWF`;
}

export function normalizeRwandaPhone(phone) {
  let digits = String(phone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('250')) digits = `0${digits.slice(3)}`;
  if (digits.length === 9 && (digits.startsWith('7') || digits.startsWith('8'))) {
    digits = `0${digits}`;
  }
  return digits;
}

export function isValidRwandaPhone(phone) {
  const normalized = normalizeRwandaPhone(phone);
  return /^07[2389]\d{7}$/.test(normalized);
}

/**
 * Resolves the configured WhatsApp base link from .env (`NEXT_PUBLIC_WHATSAPP_LINK`
 * or `NEXT_PUBLIC_WHATSAPP_NUMBER`) and appends pre-filled confirmation details
 * including the merchant name ('Iradukunda Didier'), amount, phone, and reference.
 */
export function buildWhatsAppConfirmationUrl({
  whatsappLink = PAYPACK_CLIENT_CONFIG.whatsappLink,
  whatsappNumber = PAYPACK_CLIENT_CONFIG.whatsappNumber,
  merchantName = PAYPACK_CLIENT_CONFIG.merchantName || 'Iradukunda Didier',
  amount = '',
  phone = '',
  email = '',
  txRef = '',
  paypackRef = '',
  purpose = 'Support Agasobanuye.rw',
  customMessage = '',
} = {}) {
  const rawNumber = String(whatsappNumber || '').replace(/\D/g, '');
  const cleanNumber = !rawNumber
    ? ''
    : rawNumber.startsWith('250')
    ? rawNumber
    : rawNumber.startsWith('0')
    ? `250${rawNumber.slice(1)}`
    : `250${rawNumber}`;

  const baseUrl =
    whatsappLink && /^https?:\/\//i.test(whatsappLink.trim())
      ? whatsappLink.trim()
      : cleanNumber
      ? `https://wa.me/${cleanNumber}`
      : 'https://wa.me/';

  const lines = [
    customMessage || `Muraho! Confirming Paypack payment to merchant: ${merchantName}`,
    `Merchant: ${merchantName}`,
    `Purpose: ${purpose}`,
  ];

  const numericAmount = Number(amount);
  if (Number.isFinite(numericAmount) && numericAmount > 0) {
    lines.push(`Amount: ${Math.round(numericAmount).toLocaleString()} RWF`);
  }
  if (phone) {
    lines.push(`Phone: ${phone}`);
  }
  if (email) {
    lines.push(`Account Email: ${email}`);
  }
  if (paypackRef) {
    lines.push(`Paypack Ref: ${paypackRef}`);
  }
  if (txRef) {
    lines.push(`Transaction Ref: ${txRef}`);
  }

  const message = lines.join('\n');

  try {
    const url = new URL(baseUrl);
    url.searchParams.set('text', message);
    return url.toString();
  } catch {
    const sep = baseUrl.includes('?') ? '&' : '?';
    return `${baseUrl}${sep}text=${encodeURIComponent(message)}`;
  }
}

export const PRO_SUBSCRIPTION_PLANS = [
  {
    id: 'pro_1m',
    months: 1,
    amount: 2000,
    label: '1 Month',
    purpose: 'Pro Membership (1 Month)',
    badge: '',
    savingsLabel: '',
  },
  {
    id: 'pro_3m',
    months: 3,
    amount: 5000,
    label: '3 Months',
    purpose: 'Pro Membership (3 Months)',
    badge: 'Save 17%',
    savingsLabel: 'Save 1,000 RWF',
  },
  {
    id: 'pro_12m',
    months: 12,
    amount: 18000,
    label: '12 Months',
    purpose: 'Pro Membership (12 Months)',
    badge: 'Best Value',
    savingsLabel: 'Save 6,000 RWF',
  },
];

export function resolveProPlan({ months = 1, subscriptionPrice = 2000 } = {}) {
  const numericMonths = Math.max(1, Math.min(12, Math.round(Number(months) || 1)));
  const matched = PRO_SUBSCRIPTION_PLANS.find((plan) => plan.months === numericMonths);
  const baseMonthly =
    Number.isFinite(Number(subscriptionPrice)) && Number(subscriptionPrice) >= 100
      ? Math.round(Number(subscriptionPrice))
      : 2000;

  if (matched) {
    return {
      ...matched,
      amount: matched.months === 1 ? baseMonthly : matched.amount,
    };
  }

  return {
    id: `pro_${numericMonths}m`,
    months: numericMonths,
    amount: numericMonths * baseMonthly,
    label: `${numericMonths} Months`,
    purpose: `Pro Membership (${numericMonths} Months)`,
    badge: '',
    savingsLabel: '',
  };
}

export function resolveMinimumPaymentAmount({
  subscriptionPlan = null,
  requestId = null,
  subscriptionPrice = 2000,
  months = 1,
  fallbackMin = 100,
} = {}) {
  if (subscriptionPlan === 'pro') {
    return resolveProPlan({ months, subscriptionPrice }).amount;
  }
  if (requestId) return 50;
  const fallback = Number(fallbackMin);
  return Number.isFinite(fallback) && fallback > 0 ? Math.round(fallback) : 100;
}

export function resolvePaymentPurpose({
  purpose = '',
  subscriptionPlan = null,
  months = 1,
  gameId = null,
  requestId = null,
} = {}) {
  const custom = typeof purpose === 'string' ? purpose.trim() : '';
  if (custom) return custom;
  if (subscriptionPlan === 'pro') {
    return resolveProPlan({ months }).purpose;
  }
  if (gameId) return 'Game Unlock';
  if (requestId) return 'Request Vote Boost';
  return 'Support Agasobanuye.rw';
}
