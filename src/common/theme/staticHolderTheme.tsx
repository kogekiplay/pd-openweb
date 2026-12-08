import { isValidElement } from 'react';
import type { ReactNode } from 'react';
import { ConfigProvider, message, notification } from 'antd';
import { isPlainObject } from 'lodash';
import { currentThemeSeed } from './applyThemeVars';
import { StandaloneRootHost } from './createRootWithAntdConfig';

type MessageConfig = Parameters<typeof message.open>[0];
let staticMethodsWrapped = false;

function isMessageConfig(content: Parameters<typeof message.success>[0]): content is MessageConfig {
  return (
    typeof content === 'object' &&
    content !== null &&
    !isValidElement(content) &&
    isPlainObject(content) &&
    'content' in content
  );
}

function wrapFeedbackNode(node: ReactNode, seed: string): ReactNode {
  if (node == null || typeof node === 'boolean') return node;
  return <StandaloneRootHost options={{ seed }}>{node}</StandaloneRootHost>;
}

function wrapMessageConfig(config: MessageConfig, seed: string): MessageConfig {
  const wrapped = { ...config, content: wrapFeedbackNode(config.content, seed) };
  if (config.icon != null && typeof config.icon !== 'boolean') wrapped.icon = wrapFeedbackNode(config.icon, seed);
  return wrapped;
}

function wrapStaticFeedbackMethods(): void {
  if (staticMethodsWrapped) return;
  staticMethodsWrapped = true;

  const openMessage = message.open;
  message.open = config => openMessage(wrapMessageConfig(config, currentThemeSeed()));

  for (const type of ['success', 'info', 'warning', 'error', 'loading'] as const) {
    const original = message[type];
    message[type] = (...args) => {
      const snapshotSeed = currentThemeSeed();
      const [content, ...rest] = args;
      const wrapped = isMessageConfig(content)
        ? wrapMessageConfig(content, snapshotSeed)
        : wrapFeedbackNode(content, snapshotSeed);
      return original(wrapped, ...rest);
    };
  }

  for (const type of ['open', 'success', 'info', 'warning', 'error'] as const) {
    const original = notification[type];
    notification[type] = config => {
      const snapshotSeed = currentThemeSeed();
      const wrapped = { ...config };
      for (const key of ['message', 'title', 'description', 'actions', 'btn', 'icon', 'closeIcon'] as const) {
        const node = config[key];
        if (node != null && typeof node !== 'boolean') wrapped[key] = wrapFeedbackNode(node, snapshotSeed);
      }
      return original(wrapped);
    };
  }
}

/** Modal 各自创建 holder，message 和 notification 在共享 holder 中按条捕获种子。 */
export function installStaticHolderTheme(): void {
  ConfigProvider.config({
    holderRender: children => {
      const seed = currentThemeSeed();
      return <StandaloneRootHost options={{ seed }}>{children}</StandaloneRootHost>;
    },
  });
  wrapStaticFeedbackMethods();
}
