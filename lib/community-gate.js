export const CONTRIBUTION_MOMO_DETAILS = {
  code: '156833',
  merchantName: 'Iradukunda Didier',
  ussd: '*182*8*1*156833#',
  telUri: 'tel:*182*8*1*156833%23',
};

export const GROUP_CHAT_SOCIAL_IDS = ['telegram', 'whatsapp'];

export function isGroupChatUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;

  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase();
    const path = parsed.pathname.toLowerCase();

    // Exclude one-off share intents (not group chats)
    if (host === 't.me' && path.startsWith('/share')) return false;
    if (host === 'wa.me' && (path === '/' || path === '') && parsed.searchParams.has('text')) {
      return false;
    }

    if (host === 't.me' || host === 'telegram.me' || host === 'www.t.me') {
      return true;
    }
    if (host === 'chat.whatsapp.com') {
      return true;
    }
    if (host === 'wa.me' && path.length > 1) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export function isGroupChatLink(item) {
  if (!item) return false;
  if (item.isGroupChat === true) return true;
  const id = String(item.id || '').toLowerCase();
  if (GROUP_CHAT_SOCIAL_IDS.includes(id)) return true;
  if (id.includes('telegram') || id.includes('whatsapp')) return true;
  return isGroupChatUrl(item.href || item.url || '');
}

export function canProceedToGroupJoin(acknowledgements = {}) {
  return Boolean(acknowledgements.understandsPurpose && acknowledgements.knowsMomoCode);
}

export function getGroupJoinCopy(channel = {}, language = 'en') {
  const isRw = language === 'rw';
  const name = channel.name || (channel.platform === 'whatsapp' ? 'WhatsApp' : 'Telegram');
  const code = CONTRIBUTION_MOMO_DETAILS.code;
  const merchantName = CONTRIBUTION_MOMO_DETAILS.merchantName;

  if (isRw) {
    return {
      title: `Mbere yo Kwinjira muri ${name}`,
      intro:
        'Itsinda ryacu ribaho kandi urubuga Agasobanuye.rw rukomeza gukora ku buntu kubera inkunga y’abasomyi n’abakunzi ba filime.',
      momoLabel: 'Kode ya MTN MoMo Pay',
      merchantLabel: 'Amazina',
      ussdLabel: 'USSD',
      copyCode: 'Kopera Kode',
      copied: 'Yakoperwe',
      checkboxPurpose:
        'Ndabyumva ko inkunga y’abakunzi ari yo ituma Agasobanuye.rw ikomeza gukora, isakaza amakuru, subtitles na filime nshya.',
      checkboxMomo: `Nzi ko gutera inkunga bikorwa binyuze gusa kuri MoMo Pay code ${code} (${merchantName}).`,
      supportNow: 'Tera Inkunga Nonaha',
      joinUnlocked: `Injira mu Itsinda rya ${name}`,
      joinLocked: 'Emeza ibyavuzwe hejuru kugira ngo winjire',
      closeLabel: 'Funga',
      note: 'Inkunga ni ubushake — intego ni uko buri wese yinjira asobanukiwe uko urubuga rubeshwaho.',
    };
  }

  return {
    title: `Before You Join ${name}`,
    intro:
      'Agasobanuye.rw stays online and free to use because our community contributes to hosting, streaming reliability, subtitle work, and new releases.',
    momoLabel: 'MTN MoMo Pay Code',
    merchantLabel: 'Merchant Name',
    ussdLabel: 'USSD',
    copyCode: 'Copy Code',
    copied: 'Copied',
    checkboxPurpose:
      'I understand that viewer contributions help keep Agasobanuye.rw running and online for the community.',
    checkboxMomo: `I understand contributions are sent using MoMo Pay code ${code} (${merchantName}).`,
    supportNow: 'Contribute Now',
    joinUnlocked: `Join ${name} Group`,
    joinLocked: 'Confirm both statements above to continue',
    closeLabel: 'Close dialog',
    note: 'Supporting is voluntary — we simply ask every member to understand how the platform is sustained before joining.',
  };
}
