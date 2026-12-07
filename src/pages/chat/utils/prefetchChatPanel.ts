type ChatPanelLoaders = {
  chatPanel: () => Promise<unknown>;
  inbox: () => Promise<unknown>;
  chatSession: () => Promise<unknown>;
};

export function createChatPanelPrefetcher(loaders: ChatPanelLoaders) {
  const started = new Set<keyof ChatPanelLoaders>();

  function prefetch(slot: keyof ChatPanelLoaders) {
    if (started.has(slot)) return;
    started.add(slot);

    try {
      void loaders[slot]().catch(() => {
        started.delete(slot);
      });
    } catch {
      started.delete(slot);
    }
  }

  return (isInbox?: boolean): void => {
    prefetch('chatPanel');
    prefetch(isInbox ? 'inbox' : 'chatSession');
  };
}

const prefetchChatPanel = createChatPanelPrefetcher({
  chatPanel: () => import('src/pages/chat/containers/ChatPanel'),
  inbox: () => import('src/pages/chat/components/Inbox'),
  chatSession: () => import('src/pages/chat/containers/ChatPanelSession'),
});

export default prefetchChatPanel;
