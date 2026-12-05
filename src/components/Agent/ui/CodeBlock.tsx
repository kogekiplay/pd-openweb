import { useEffect, useState } from 'react';
import styled from 'styled-components';
import copy from 'src/utils/copyToClipboard';
import { EMBED_LANGUAGE_PREFIX, resolveEmbed } from './embed';
import { ChartSkeleton } from './embed/Chart';
import { IconCopy } from './icons';
import { MermaidBlock } from './MermaidBlock';
import { colors, spacing, transitions, typography } from './tokens';

// 图表围栏语言（mingo_embed_data_chart）：流式半包 JSON 时用它判断「确定是 chart」，先占位
const CHART_EMBED_LANGUAGE = `${EMBED_LANGUAGE_PREFIX}chart`;

const Root = styled.div`
  margin: ${spacing.md} 0;
  border: 1px solid ${colors.border};
  border-radius: var(--radius-md);
  background: ${colors.backgroundMuted};
  overflow: hidden;
`;

const Header = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: ${spacing.md};
  padding: 10px var(--space-3) var(--space-2);
`;

const Language = styled.div`
  color: ${colors.textMuted};
  font-size: var(--font-xs);
  font-weight: 500;
  line-height: 18px;
  text-transform: uppercase;
  letter-spacing: 0.04em;
`;

const CopyButton = styled.button`
  display: inline-flex;
  align-items: center;
  gap: ${spacing.xs};
  flex: 0 0 auto;
  height: 24px;
  padding: 0 var(--space-2);
  border: 1px solid ${colors.border};
  border-radius: var(--radius-sm);
  background: ${colors.background};
  color: ${colors.textMuted};
  font-size: var(--font-xs);
  line-height: 18px;
  cursor: pointer;
  transition:
    background ${transitions.hover},
    border-color ${transitions.hover},
    color ${transitions.hover};

  &:hover {
    border-color: ${colors.borderHover};
    background: ${colors.backgroundHover};
    color: ${colors.text};
  }

  svg {
    width: 14px;
    height: 14px;
  }
`;

const Body = styled.div`
  overflow-x: auto;
  overflow-y: hidden;
  padding: 0 var(--space-3) 10px;
`;

const Pre = styled.pre`
  margin: 0;
  color: ${colors.text};
  font-family: ${typography.monoFamily};
  font-size: var(--font-xs);
  font-weight: 400;
  line-height: 18px;
  white-space: pre;
`;

export function CodeBlock({ code, language, isStreaming, showCopyButton = true, className }: { className?: string; [key: string]: any }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return undefined;
    const timer = window.setTimeout(() => setCopied(false), 1600);

    return () => window.clearTimeout(timer);
  }, [copied]);

  if (language === 'mermaid') return <MermaidBlock code={code} isStreaming={isStreaming} />;

  // mingo_embed_data_<suffix> 代码块：按后缀分发到对应卡片组件渲染结构化数据；
  // 未登记后缀 / JSON 残缺时 resolveEmbed 返回 null，自然回退成下方的普通代码块。
  const embed = resolveEmbed(language, code);

  if (embed) {
    const { Component, data } = embed;

    return <Component data={data} isStreaming={isStreaming} />;
  }

  // 流式期间已确定是 chart 围栏，但 JSON 还没流完（resolveEmbed 因半包返回 null）：
  // 先展示图表占位 loading，避免裸 JSON 代码块闪现。非流式（最终仍解析失败）则照常回退普通代码块。
  if (isStreaming && (language || '').trim() === CHART_EMBED_LANGUAGE) {
    return <ChartSkeleton />;
  }

  async function handleCopy() {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(code);
        setCopied(true);
        return;
      } catch {
        // 非 HTTPS 或 WebView 权限受限时回退 copyToClipboard
      }
    }
    try {
      await copy(code);
      setCopied(true);
    } catch {
      // ignore
    }
  }

  const showHeader = language || showCopyButton;

  return (
    <Root className={className}>
      {showHeader && (
        <Header>
          {language ? <Language>{language}</Language> : <span />}
          {showCopyButton && (
            <CopyButton type="button" onClick={handleCopy}>
              <IconCopy />
              {copied ? _l('已复制') : _l('复制')}
            </CopyButton>
          )}
        </Header>
      )}
      <Body>
        <Pre>{code}</Pre>
      </Body>
    </Root>
  );
}
