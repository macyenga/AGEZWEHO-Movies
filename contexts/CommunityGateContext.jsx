import { createContext, useCallback, useContext, useState } from 'react';
import CommunityJoinModal from '../components/CommunityJoinModal';

const CommunityGateContext = createContext({
  openGroupJoin: () => {},
  closeGroupJoin: () => {},
});

export function CommunityGateProvider({ children }) {
  const [activeChannel, setActiveChannel] = useState(null);

  const openGroupJoin = useCallback((channel) => {
    if (!channel || !channel.href) return;
    setActiveChannel({
      id: channel.id || 'telegram',
      name: channel.name || (String(channel.id || '').toLowerCase().includes('whatsapp') ? 'WhatsApp' : 'Telegram'),
      href: channel.href,
      platform: channel.platform || (String(channel.id || '').toLowerCase().includes('whatsapp') ? 'whatsapp' : 'telegram'),
    });
  }, []);

  const closeGroupJoin = useCallback(() => {
    setActiveChannel(null);
  }, []);

  return (
    <CommunityGateContext.Provider value={{ openGroupJoin, closeGroupJoin }}>
      {children}
      <CommunityJoinModal
        open={Boolean(activeChannel)}
        channel={activeChannel}
        onClose={closeGroupJoin}
      />
    </CommunityGateContext.Provider>
  );
}

export function useCommunityGate() {
  return useContext(CommunityGateContext);
}
