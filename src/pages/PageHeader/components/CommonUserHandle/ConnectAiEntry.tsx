import { useEffect, useRef, useState } from 'react';
import styled from 'styled-components';
import { Icon } from 'ming-ui';
import openAuthorAjax from 'src/api/openAuthor';
import retryableComponent from 'src/utils/retryableComponent';

const ConnectAiDialog = retryableComponent(
  () => import(/* webpackChunkName: "connect-ai-dialog" */ './ConnectAiDialog'),
  { dismiss: props => (props as { onCancel: () => void }).onCancel() },
);

const ConnectAiButton = styled.button`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: var(--pd-control-height, 32px);
  padding: 0 var(--space-3);
  margin-right: var(--space-3);
  border-radius: var(--radius-pill);
  background: var(--pd-subtle-bg, var(--color-mingo-transparent-light));
  border: 1px solid var(--pd-border-subtle, var(--color-border-primary));
  cursor: pointer;
  color: var(--color-text-primary);
  font: inherit;

  .Icon {
    margin-right: 6px;
    font-size: var(--font-xl);
    color: var(--pd-accent, var(--color-mingo));
  }

  .icon-loading_button {
    display: inline-block;
    animation: rotate 0.6s infinite linear;
  }

  &:enabled:hover {
    background: var(--pd-accent-soft, var(--color-mingo-transparent));
    border-color: var(--pd-accent, var(--color-mingo-light));
    color: var(--pd-accent-text, var(--color-mingo));
  }

  &:focus-visible {
    outline: 2px solid var(--pd-focus-ring, var(--color-mingo));
    outline-offset: 2px;
  }

  &:disabled {
    cursor: not-allowed;
    opacity: 0.6;
  }
`;

export default function ConnectAiEntry({ projectId }: { projectId?: string; [key: string]: any }) {
  const [visible, setVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [initialPersonalTokens, setInitialPersonalTokens] = useState(null);
  const ajaxRef = useRef<ApiResult | null>(null);

  useEffect(() => {
    return () => {
      ajaxRef.current?.abort?.();
      ajaxRef.current = null;
    };
  }, []);

  const handleOpen = () => {
    if (loading) return;

    if (!projectId || projectId === 'external') {
      setInitialPersonalTokens(null);
      setVisible(true);
      return;
    }

    ajaxRef.current?.abort?.();
    const request = openAuthorAjax.getPATsByProject({ status: 1, projectId });

    ajaxRef.current = request;
    setLoading(true);

    request
      .then(res => {
        setInitialPersonalTokens(res || []);
        setVisible(true);
      })
      .finally(() => {
        ajaxRef.current = null;
        setLoading(false);
      });
  };

  return (
    <>
      <ConnectAiButton type="button" disabled={loading} onClick={handleOpen}>
        <Icon icon={loading ? 'loading_button' : 'auto_awesome'} />
        <span className="bold">{_l('连接 AI')}</span>
      </ConnectAiButton>
      {visible && (
        <ConnectAiDialog
          visible={visible}
          projectId={projectId}
          initialPersonalTokens={initialPersonalTokens}
          onCancel={() => setVisible(false)}
        />
      )}
    </>
  );
}
