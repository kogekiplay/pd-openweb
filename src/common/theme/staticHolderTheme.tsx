import { isValidElement } from 'react';
import { ConfigProvider, message, notification } from 'antd';
import { isPlainObject } from 'lodash';
import AntdConfigProvider from 'src/common/providers/theme/AntdConfigProvider';
import { currentThemeSeed } from './applyThemeVars';
import { hasStandaloneRootWrapper, resolveStandaloneAntdTheme, wrapStandaloneRootTree } from './standaloneRootHost';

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

function wrapMessageConfig(config: MessageConfig, seed: string): MessageConfig {
  const wrapped = { ...config, content: wrapStandaloneRootTree(config.content, seed) };
  if (config.icon != null && typeof config.icon !== 'boolean') wrapped.icon = wrapStandaloneRootTree(config.icon, seed);
  return wrapped;
}

function wrapStaticFeedbackMethods(): void {
  if (staticMethodsWrapped) return;
  staticMethodsWrapped = true;

  const openMessage = message.open;
  message.open = config =>
    openMessage(hasStandaloneRootWrapper() ? wrapMessageConfig(config, currentThemeSeed()) : config);

  for (const type of ['success', 'info', 'warning', 'error', 'loading'] as const) {
    const original = message[type];
    message[type] = (...args) => {
      if (!hasStandaloneRootWrapper()) return original(...args);
      const snapshotSeed = currentThemeSeed();
      const [content, ...rest] = args;
      const wrapped = isMessageConfig(content)
        ? wrapMessageConfig(content, snapshotSeed)
        : wrapStandaloneRootTree(content, snapshotSeed);
      return original(wrapped, ...rest);
    };
  }

  for (const type of ['open', 'success', 'info', 'warning', 'error'] as const) {
    const original = notification[type];
    notification[type] = config => {
      if (!hasStandaloneRootWrapper()) return original(config);
      const snapshotSeed = currentThemeSeed();
      const wrapped = { ...config };
      for (const key of ['message', 'title', 'description', 'actions', 'btn', 'icon', 'closeIcon'] as const) {
        const node = config[key];
        if (node != null && typeof node !== 'boolean') wrapped[key] = wrapStandaloneRootTree(node, snapshotSeed);
      }
      return original(wrapped);
    };
  }
}

/**
 * 让 antd 的静态方法（message / notification / Modal.info 这些）也走主题。
 *
 * 【为什么需要】它们渲染在 React 树之外，三处 ConfigProvider（router / Application / FunctionWrap）都罩不住。
 * 全局 alert（ming-ui/functions/alert 的 antAlert）用的就是静态 message —— 页面上只要有 ConfigProvider
 * 带了 theme，antd 在 dev 下每弹一次提示都报
 * 「[antd: message] Static function can not consume context like dynamic theme. Please use 'App' component instead.」
 * antd 给这种场景留的口子就是 ConfigProvider.config({ holderRender })。
 *
 * Modal 的静态方法各自创建 holder。message / notification 共享 holder，因此每条反馈在打开时包装内容。
 */
export function installStaticHolderTheme(): void {
  ConfigProvider.config({
    holderRender: children => {
      const seed = currentThemeSeed();
      if (hasStandaloneRootWrapper()) return wrapStandaloneRootTree(children, seed);
      return <AntdConfigProvider theme={resolveStandaloneAntdTheme(seed)}>{children}</AntdConfigProvider>;
    },
  });
  wrapStaticFeedbackMethods();
}
