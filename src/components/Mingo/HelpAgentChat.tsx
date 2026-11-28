import { useEffect, useState } from 'react';
import Agent from 'src/components/Agent';
import { getSavedHelpAgentSessionId, HELP_AGENT_NAME } from 'src/components/Agent/agentService';
import MingoWelcome from './ChatBot/components/MingoWelcome';

export default function HelpAgentChat({
  updateIsChatting = () => {},
}: {
  updateIsChatting?: (value: boolean) => void;
}) {
  const [initialSessionId, setInitialSessionId] = useState(getSavedHelpAgentSessionId);
  const [chatting, setChatting] = useState(() =>
    Boolean(window.mingoInitialMessage || window.mingoInitialSessionId || initialSessionId),
  );

  useEffect(() => {
    updateIsChatting(chatting);
  }, [chatting, updateIsChatting]);

  if (!chatting) return <MingoWelcome helpMode onStartTask={() => setChatting(true)} />;

  return (
    <Agent
      runtime={{
        agentName: HELP_AGENT_NAME,
        helpMode: true,
        autoFocus: true,
        initialSessionId,
        rememberHelpSession: true,
        disableSessionRestore: true,
        onSessionUnavailable: () => {
          setInitialSessionId('');
          setChatting(false);
        },
      }}
    />
  );
}
