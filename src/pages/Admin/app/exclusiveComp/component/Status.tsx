import { useState } from 'react';
import { useEffect } from 'react';
import styled from 'styled-components';
import { LoadDiv } from 'ming-ui';

const StatusWrap = styled.span`
  display: flex;
  align-items: center;
  .circlePoint {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    margin-right: var(--space-1);
    display: inline-block;
  }
  .statusText {
    font-size: var(--font-xs);
  }
`;

const STATUS_CONFIG = {
  0: {
    text: _l('创建中，请稍候（约需要几分钟）...'),
    textColor: 'var(--color-background-inverse)',
    loading: true,
    icon: null,
    color: null,
  },
  1: {
    text: _l('创建失败'),
    textColor: 'var(--color-error-text)',
    loading: false,
    icon: 'icon-cancel',
    color: 'var(--color-error)',
  },
  2: {
    text: _l('运行中'),
    textColor: 'var(--color-text-secondary)',
    loading: false,
    icon: null,
    color: 'var(--color-task)',
  },
  3: {
    text: _l('启动中'),
    textColor: 'var(--color-text-secondary)',
    loading: false,
    icon: null,
    color: 'var(--color-task)',
  },
  4: {
    text: _l('停止中'),
    textColor: 'var(--color-warning-text)',
    loading: false,
    icon: null,
    color: 'var(--color-warning-text)',
  },
  5: {
    text: _l('已停止'),
    textColor: 'var(--color-text-secondary)',
    loading: false,
    icon: null,
    color: 'var(--color-text-disabled)',
  },
  6: {
    text: _l('重启中'),
    textColor: 'var(--color-warning-text)',
    loading: false,
    icon: null,
    color: 'var(--color-warning-text)',
  },
  7: {
    text: _l('销毁中'),
    textColor: 'var(--color-warning-text)',
    loading: false,
    icon: null,
    color: 'var(--color-warning-text)',
  },
  8: {
    text: _l('已销毁'),
    textColor: 'var(--color-text-secondary)',
    loading: false,
    icon: null,
    color: 'var(--color-text-disabled)',
  },
  9: {
    text: _l('销毁失败'),
    textColor: 'var(--color-error-text)',
    loading: false,
    icon: 'icon-cancel',
    color: 'var(--color-error)',
  },
};

type StatusConfig = { text: string; textColor?: string | null; loading?: boolean; icon?: string | null; color?: string | null };
type StatusProps = {
  text?: string | undefined;
  className?: string | undefined;
  textColor?: string | undefined;
  value?: number | string | null | undefined;
  statusConfig?: Record<string, StatusConfig> | undefined;
};

function Status(props: StatusProps) {
  const { text = '', className = '', textColor = '', value = null, statusConfig } = props;

  const [config, setConfig] = useState<StatusConfig | undefined>(statusConfig ? statusConfig[value!] : STATUS_CONFIG[value as keyof typeof STATUS_CONFIG]);

  useEffect(() => {
    setConfig(statusConfig ? statusConfig[value!] : STATUS_CONFIG[value as keyof typeof STATUS_CONFIG]);
  }, [value]);

  if (!config) return null;

  return (
    <StatusWrap className={className}>
      {config.loading ? (
        <LoadDiv size="small" className="mRight12" />
      ) : (
        <span
          className={config.icon ? `${config.icon} mRight6` : 'circlePoint'}
          style={
            config.icon
              ? {
                  color: config.color as string | undefined,
                }
              : {
                  background: config.color as string | undefined,
                }
          }
        ></span>
      )}

      <span
        className="statusText"
        style={{
          color: textColor || (config.textColor as string | undefined),
        }}
      >
        {text || config.text}
      </span>
    </StatusWrap>
  );
}

export default Status;
