import { useEffect, useState } from 'react';
import styled from 'styled-components';
import { Dialog, LoadDiv } from 'ming-ui';
import functionWrap from 'ming-ui/components/FunctionWrap';
import fixedDataController from 'src/api/fixedData';

const DialogWrap = styled(Dialog)`
  height: 560px !important;
  max-height: 560px !important;
  .mui-dialog-header {
    border-bottom: 1px solid var(--color-border-primary);
    display: none;
  }
  .mui-dialog-body {
    padding: 0 !important;
    overflow: hidden !important;
  }
  .container {
    height: 100%;
    display: flex;
    border-radius: var(--radius-md);
    overflow: hidden;
    background: var(--color-background-primary);
  }
  .sidebarWrap {
    width: 200px;
    background-color: var(--color-background-secondary);
  }
  .sidebarItem {
    height: 36px;
    line-height: 36px;
    padding: 0 var(--space-6);
    cursor: pointer;
    &:hover {
      background-color: var(--color-background-hover);
    }
    &.active {
      font-weight: bold;
      color: var(--color-link-hover);
      background-color: var(--color-primary-transparent);
    }
  }
  .shortcutSection {
    flex: 1;
    min-width: 0;
    min-height: 0;
    height: 100%;
    padding: 0 36px var(--space-5);
    overflow-y: auto;
    background-color: var(--color-background-card);
  }
  .shortcutItem {
    height: 36px;
  }
  .shortcutKey {
    min-width: 24px;
    height: 24px;
    line-height: 24px;
    padding: 0px 5px;
    text-align: center;
    border-radius: var(--radius-sm);
    background-color: var(--color-background-secondary);
    border: 1px solid var(--color-border-primary);
    margin-left: 6px;
    font-family: -apple-system、Segoe UI Variable Display、Segoe UI-MONOSPACE;
  }
  .subTitle {
    border-bottom: 1px solid var(--color-border-secondary);
    padding-bottom: 10px;
  }
  .sectionTitle {
    margin-top: 30px;
    font-size: var(--font-md);
    font-weight: bold;
    color: var(--color-text-title);
  }
`;

/**
 * HotKeys.json 响应是服务端 dynamic（src/api/fixedDataTypes.ts 记录：无 swagger operation、无 DTO），
 * 下面只是**本组件真实消费到的字段视图**：未读取的键不声明、不裁剪、运行时原样保留。
 * 字段类型来自既有消费代码本身（`split(' ')` ⇒ string；渲染为文本 ⇒ string|undefined）。
 */
interface HostKeyShortcut {
  action?: string | undefined;
  'shortcut-mac'?: string | undefined;
  'shortcut-win'?: string | undefined;
}

interface HostKeySection {
  section?: string | undefined;
  description?: string | undefined;
  shortcuts?: HostKeyShortcut[] | undefined;
  children?: HostKeySection[] | undefined;
}

/**
 * 弹窗入口的唯一真实来源：`dialogKeyboardShortcuts()` 经 ming-ui `functionWrap` 挂载。
 * FunctionWrap 注入（src/ming-ui/components/FunctionWrap.tsx:88-100）：
 * - visible：未自定义 visibleName 时恒为 true；
 * - onClose：恒为函数（destroy + 调用方 onClose），组件把它作为 Dialog onCancel 传入。
 */
export interface KeyboardShortcutsProps {
  visible: boolean;
  onClose?: (() => unknown) | undefined;
}

export default function KeyboardShortcuts(props: KeyboardShortcutsProps) {
  const { visible, onClose = () => {} } = props;
  const [activeSection, setActiveSection] = useState(0);
  const [shortcutsData, setShortcutsData] = useState<HostKeySection[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fixedDataController
      .loadHostKeys({ langType: getCurrentLangCode() })
      .then(res => {
        setShortcutsData(res);
        setLoading(false);
      })
      .catch(() => {
        setLoading(false);
      });
  }, []);

  // 检测操作系统
  const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
  const shortcutKey = isMac ? 'shortcut-mac' : 'shortcut-win';

  const renderShortcut = (shortcut: HostKeyShortcut) => {
    if (!shortcut[shortcutKey]) return null;
    return shortcut[shortcutKey].split(' ').map((v, index: number) => (
      <span key={index} className="shortcutKey">
        {v}
      </span>
    ));
  };

  const renderShortcutsList = (shortcuts?: HostKeyShortcut[]) => {
    if (!shortcuts || shortcuts.length === 0) return null;

    return shortcuts.map((shortcut, index: number) => (
      <div key={index} className="shortcutItem flexRow alignItemsCenter">
        <span className="textPrimary flex">{shortcut.action}</span>
        {renderShortcut(shortcut)}
      </div>
    ));
  };

  const renderContent = (data?: HostKeySection, level = 0) => {
    if (!data) return null;

    return (
      <div className="mTop8">
        {data.shortcuts && renderShortcutsList(data.shortcuts)}

        {data.children &&
          data.children.map((child, index: number) => (
            <div key={index}>
              {child.section && (
                <div className={level === 0 ? 'sectionTitle subTitle' : 'mTop20 textSecondary'}>{child.section}</div>
              )}

              {renderContent(child, level + 1)}
            </div>
          ))}
      </div>
    );
  };

  const renderSection = (section: HostKeySection | undefined, sectionIndex: number) => {
    if (!section) return null;

    return (
      <div key={sectionIndex} className="shortcutSection">
        <div className="Font18 bold mTop18 mBottom8">{section.section}</div>
        <div className="textSecondary">{section.description}</div>
        <div className="sectionContent mTop20">{renderContent(section)}</div>
      </div>
    );
  };

  return (
    <DialogWrap
      className="keyboardShortcutsDialog"
      visible={visible}
      title={null}
      onCancel={onClose}
      width={800}
      footer={null}
    >
      {loading ? (
        <div className="container justifyCenter alignItemsCenter">
          <LoadDiv />
        </div>
      ) : (
        <div className="container">
          <div className="sidebarWrap">
            <div className="mTop18 mBottom20 pLeft24 bold Font17">{_l('键盘快捷键')}</div>
            {shortcutsData.map((section, index) => (
              <div
                key={index}
                className={`sidebarItem ${activeSection === index ? 'active' : ''}`}
                onClick={() => setActiveSection(index)}
              >
                {section.section}
              </div>
            ))}
          </div>
          {renderSection(shortcutsData[activeSection], activeSection)}
        </div>
      )}
    </DialogWrap>
  );
}

export const dialogKeyboardShortcuts = (props?: Partial<KeyboardShortcutsProps>) =>
  functionWrap(KeyboardShortcuts, { ...props });
