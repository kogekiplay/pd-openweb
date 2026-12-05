import type { CSSProperties } from 'react';
import styled from 'styled-components';
import chatBotDefaultIcon from 'src/pages/Chatbot/assets/profile.png';

const GuideWrap = styled.div`
  padding: 0 var(--space-4);
  height: 50px;
  background: var(--color-background-primary);
  box-shadow: var(--shadow-lg);
  border-radius: var(--radius-md);
  img {
    width: 20px;
    margin-right: 6px;
  }
`;

export default ({ style }: { style?: CSSProperties | undefined }) => {
  return (
    <GuideWrap className="t-inline-flex t-items-center" style={style}>
      <img src={chatBotDefaultIcon} alt="chatBotDefaultIcon" />
      <span>{_l('配置完成，现在可以直接和机器人对话啦～ 若需进一步修改，请前往流程配置')}</span>
    </GuideWrap>
  );
};
