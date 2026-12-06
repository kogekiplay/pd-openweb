import { createRoot } from 'react-dom/client';
import { ConfigProvider } from 'antd';
import _ from 'lodash';
import { StyleSheetManager } from 'styled-components';
import shouldForwardProp from 'src/common/shouldForwardProp';
import { currentThemeSeed } from 'src/common/theme/applyThemeVars';
import { antdTheme } from 'src/common/theme/palette';
import { hasStandaloneRootWrapper, wrapStandaloneRootTree } from 'src/common/theme/standaloneRootHost';
import { browserIsMobile } from 'src/utils/common';

/**
 * 使用方法
 * import functionWrap from 'ming-ui/components/FunctionWrap';
 * import DialogSelectOrgRole from './DialogSelectOrgRole';
 * // visibleName: 传入子组件的属性名 默认为 "visible"
 * // closeFnName: 关闭组件属性名 默认为 "onClose"
 * export const selectRole = props => functionWrap(DialogSelectOrgRole, { ...props, visibleName: 'orgRoleDialogVisible', closeFnName: 'onHide'  });
 */

export default function (Comp, { onDismiss, ...props }: Record<string, any> = {}) {
  const div = document.createElement('div');
  let destroyed = false;

  document.body.appendChild(div);

  const root = createRoot(div);

  const handlePopState = () => !browserIsMobile() && destroy();

  /* 【unmount 必须挪出 React 的渲染/提交阶段】
     React 18 起，在 React 正在渲染时同步调 root.unmount() 会报
     "Attempted to synchronously unmount a root while React was already rendering.
      React cannot finish unmounting the root until the current render has completed,
      which may lead to a race condition."

     这条路径真实存在且不止一处：关闭记录详情时
       Commenter.componentWillUnmount → MentionsInput 的 input.destroy()
       → 这里的 onClose → destroy() → root.unmount()
     也就是【在另一棵树的卸载提交过程中】去拆自己这棵树。

     destroyed 标记仍然同步置位（防重复调用、后续的 onClose 立刻短路），
     只把真正的 unmount + 摘节点推到微任务里 —— 那时当前这轮渲染已经结束。
     用 queueMicrotask 而不是 setTimeout：同一帧内完成，弹窗关闭不会慢一拍。 */
  function destroy() {
    if (destroyed) return;
    destroyed = true;

    window.removeEventListener('popstate', handlePopState);

    queueMicrotask(() => {
      root.unmount();

      if (div && div.parentNode) {
        div.parentNode.removeChild(div);
      }
    });
    if (typeof onDismiss === 'function') onDismiss();
  }

  window.addEventListener('popstate', handlePopState);

  /* 【这是另一棵 React 树】createRoot 起的树不继承 preall 里那层 StyleSheetManager，
     styled-components 又没有全局开关（shouldForwardProp 走 context）。不挂这一层，
     所有走 functionWrap 的弹窗里的 styled 组件都会把自定义 prop 透传到 DOM 上，
     控制台成片地刷 `React does not recognize the xxx prop on a DOM element`
     （记录新建/详情弹窗里的 showTitle / titleColor / isEditing / hasContent … 就是这么漏的）。
     主应用树里同一批组件不报，因为那边被 preall 罩着 —— 这也是为什么按组件名全仓搜
     搜不出所以然：区别不在组件，在它挂在哪棵树上。 */
  /* 【同理，ConfigProvider 也不继承】上面那段说的是 styled-components，
     antd 有一模一样的问题：createRoot 起的树不在 Application 那层
     <ConfigProvider theme={{ token: { colorPrimary } }}> 下面，
     于是 antd 自己 CSS-in-JS 算出来的 token 全是【默认蓝】。

     表现极具迷惑性：同一个弹窗里，走我们 CSS 变量的部分（主按钮底色）是应用色，
     走 antd token 的部分（:focus-visible 轮廓、Select 的选中底、Picker 的今天）
     是蓝的。2026-09-19 查「创建记录弹层关闭叉的聚焦环为什么是蓝的」就是这条。

     主色从 documentElement 的 inline style 上读 —— 主题引擎写在那儿，
     与当前在哪个应用、走哪条路由无关。弹窗是短命的，挂载时读一次即可。 */
  const primaryColor = getComputedStyle(document.documentElement).getPropertyValue('--color-primary').trim();
  const snapshotSeed = currentThemeSeed() || primaryColor;

  const content = (
    <StyleSheetManager shouldForwardProp={shouldForwardProp}>
      <Comp
        {...(props.visibleName ? { [props.visibleName]: true } : { visible: true })}
        {...props}
        onClose={(...args) => {
          destroy();
          if (_.isFunction(props.onClose)) {
            props.onClose(...args);
          }
        }}
        onCancel={() => {
          destroy();
          if (_.isFunction(props.onCancel)) {
            props.onCancel();
          }
        }}
        {...(props.closeFnName
          ? {
              [props.closeFnName]: () => {
                destroy();
                if (_.isFunction(props[props.closeFnName])) {
                  props[props.closeFnName]();
                }
              },
            }
          : {})}
      />
    </StyleSheetManager>
  );
  root.render(
    hasStandaloneRootWrapper() ? (
      wrapStandaloneRootTree(content, snapshotSeed)
    ) : (
      <ConfigProvider {...(primaryColor ? { theme: antdTheme(primaryColor) } : {})}>{content}</ConfigProvider>
    ),
  );
}
