import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import type { ForwardedRef } from 'react';
import _ from 'lodash';
import { WIDGETS_TO_API_TYPE_ENUM } from 'pages/widgetConfig/config/widget';
import { arrayOf, bool, func, number, shape, string } from 'prop-types';
import styled from 'styled-components';
import { Icon } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import { validateFnExpression } from 'src/utils/common';
import type { CodeEditHandle, CodeEditProps, FormulaEditorError } from '../editorTypes';
import FunctionEditor from './FunctionEditor';

const Con = styled.div<{ $readOnly: boolean }>`
  padding: ${({ $readOnly }) => ($readOnly ? '4px 6px;' : '20px 0 0;')};
  height: 100%;
  display: flex;
  flex-direction: column;
  position: relative;
  .description {
    font-size: var(--font-xs);
    color: var(--color-text-tertiary);
    font-weight: normal;
    margin-bottom: -10px;
    margin-top: 6px;
  }
  .subListInfo {
    display: flex;
    align-items: center;
    color: var(--color-text-tertiary);
    .icon {
      font-size: var(--font-xl);
      margin-right: 2px;
    }
  }
`;

const Title = styled.div`
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  .controlName {
    flex: 1;
    display: flex;
    padding-right: 50px;
  }
  .name {
    font-size: var(--font-2xl);
    font-weight: bold;
    max-width: 300px;
  }
  .equal {
    font-size: var(--font-2xl);
    font-weight: bold;
    color: var(--color-text-secondary);
    margin: 0 6px;
    font-family: monospace;
  }
`;

const PlaceHolder = styled.div`
  z-index: 2;
  position: absolute;
  left: 10px;
  top: 9px;
  color: var(--color-text-disabled);
  font-size: var(--font-md);
`;

const TestButton = styled.div`
  display: inline-flex;
  justify-content: center;
  flex-shrink: 0;
  cursor: pointer;
  width: 48px;
  height: 24px;
  line-height: 22px;
  background: var(--color-background-primary);
  border-radius: var(--radius-sm) var(--radius-sm) var(--radius-sm) var(--radius-sm);
  border: 1px solid var(--color-primary);
  font-size: var(--font-xs);
  color: var(--color-primary);
  &:hover {
    background: var(--color-primary-solid);
    color: var(--color-on-primary);
  }
`;

const Editor = styled.div<{ $readOnly: boolean }>`
  flex: 1;
  padding: ${({ $readOnly }) => ($readOnly ? '0px' : '20px 0;')}
  overflow: hidden;
  /* CM6：.CodeMirror → .cm-editor，内容区在 .cm-content 上 */
  .cm-editor {
    width: 100%;
    height: 100%;

    &.cm-focused {
      outline: none;
    }
  }
  .cm-scroller {
    font-family: Monaco, monospace;
    font-size: var(--font-md);
    overflow: auto;
  }
  /* 已知 / 未知函数名。CM5 时代 .cm-customFn 是 JS mode 按注入的 keywords 染的色；
     现在由 formulaMarks 的 fnName 装饰器给，类名沿用以免样式失联，并补一个未知函数的红色。 */
  .cm-customFn {
    color: var(--color-success-text);
  }
  .cm-unknownFn {
    color: var(--color-error-text);
  }
  .cm-system {
    color: var(--color-warning-text);
  }
`;

const Error = styled.div`
  color: var(--color-error);
  font-size: var(--font-sm);
  font-weight: 600;
  padding: var(--space-2) 0;
  .icon {
    margin-right: var(--space-1);
  }
`;

function getControlDescription(type: number | undefined) {
  let result;

  switch (type) {
    case WIDGETS_TO_API_TYPE_ENUM.SWITCH:
      result = _l('为检查项字段赋值时请使用true/false，true为选中，false为不选中');
      break;
    case WIDGETS_TO_API_TYPE_ENUM.LOCATION:
      result = _l(
        '输入位置坐标信息：[x,y,标题,详细地址]。示例: [121.473667,31.230525,"Shanghai","address"]。使用WGS84坐标系，标题、详细地址可不输入',
      );
      break;
  }

  return result;
}

function CodeEdit(props: CodeEditProps, ref: ForwardedRef<CodeEditHandle>) {
  const {
    isWorksheetFlow,
    isCustom,
    control = {},
    mode,
    type,
    value,
    title,
    placeholder,
    controls = [],
    renderTag,
    appId,
    worksheetId,
    projectId,
    showTestButton,
    dialogWidth,
    onClick = () => {},
    onChange = () => {},
    insertTagToEditor = () => {},
    openTestFunctionDialog = () => {},
  } = props;
  const cache = useRef<{ error?: FormulaEditorError | undefined }>({});
  const [error, updateError] = useState<FormulaEditorError | undefined>();

  const setError = (error: FormulaEditorError | undefined) => {
    updateError(error);
    cache.current.error = error;
  };

  // const [error, setError] = useState(undefined);
  const readOnly = mode === 'read';
  const editorDomRef = useRef<HTMLDivElement>(null);
  const editorRef = useRef<FunctionEditor | undefined>(undefined);
  const description = getControlDescription(control.type);
  useEffect(() => {
    let ownedEditor: FunctionEditor | undefined;
    const handleChange = (notify = true) => {
      const editor = editorRef.current;
      if (!editor) return;
      if (notify) onChange();
      if (editorRef.current !== editor) return;
      const available = validateFnExpression(editor.getValue(), type);

      if (!cache.current.error && !available) {
        setError({ text: _l('语法错误'), type: 'run' });
      } else if (available && cache.current.error && cache.current.error.type === 'run') {
        setError(undefined);
      }
    };

    if (editorDomRef.current) {
      const functionEditor = new FunctionEditor(editorDomRef.current, {
        value,
        options: {
          readOnly: mode === 'read' ? 'nocursor' : undefined,
          placeholder: !readOnly && _l('编辑时支持空格、缩进、换行'),
        },
        getControlName: (controlId: string) => (_.find(controls, { controlId }) || {}).controlName,
        controls,
        renderTag,
        type,
        onChange: handleChange,
        insertTagToEditor,
        onError: setError,
      });
      ownedEditor = functionEditor;
      editorRef.current = window.functionEditor = functionEditor;
      functionEditor.ready
        ?.then(() => {
          if (editorRef.current === functionEditor) {
            handleChange(false);
          }
        })
        .catch(() => {
          if (editorRef.current === functionEditor) setError({ text: _l('加载失败') });
        });
    }

    return () => {
      ownedEditor?.destroy();
      if (editorRef.current === ownedEditor) editorRef.current = undefined;
      if (window.functionEditor === ownedEditor) window.functionEditor = undefined;
    };
  }, []);
  useEffect(() => {
    if (readOnly && editorRef.current) {
      editorRef.current.setValue(value);
    }
  }, [value]);
  useImperativeHandle(ref, (): CodeEditHandle => ({
    insertTag: (tag, position) => editorRef.current?.insertTag(tag, position),
    insertFn: (value, position) => editorRef.current?.insertFn(value, position),
    getValue: () => editorRef.current?.getValue() ?? value ?? '',
    setValue: next => editorRef.current?.setValue(next),
  }));
  const subListHelpUrl = 'https://help.mingdao.com/worksheet/function-examples/#sumform';
  return (
    <Con $readOnly={readOnly} onClick={onClick}>
      {!readOnly && (
        <Title>
          <div className="controlName">
            <span className="name ellipsis">{title}</span>
            <span className="equal">=</span>
          </div>
          {isCustom && control.type === 34 && (
            <Tooltip
              placement="bottom"
              title={
                <div
                  style={{
                    width: 360,
                    whiteSpace: 'break-spaces',
                  }}
                  dangerouslySetInnerHTML={{
                    __html: _l(
                      '1.函数返回值需要保证和当前子表的数据结构完全一致，从而对子表数据进行全量替换更新。否则将会导致未知异常问题。%02.此功能仅提供给熟悉代码的用户使用，可以自由处理子表数据实现复杂业务逻辑。普通用户请谨慎使用！%1',
                      '<br /><br />',
                      `<br /><br /><a target="_blank" href="${md.global.Config.HelpUrl ? subListHelpUrl.replace('https://help.mingdao.com', md.global.Config.HelpUrl) : subListHelpUrl}">${_l('查看代码说明>')}</a>`,
                    ),
                  }}
                />
              }
            >
              <div className="subListInfo">
                <Icon icon="novice-circle" /> {_l('子表更新说明')}
              </div>
            </Tooltip>
          )}
          {showTestButton && (
            <TestButton
              onClick={() => {
                openTestFunctionDialog({
                  isWorksheetFlow,
                  appId,
                  worksheetId,
                  projectId,
                  width: dialogWidth,
                  control,
                  value: editorRef.current?.getValue() ?? value ?? '',
                  title,
                  controls,
                  editorRef: editorRef.current,
                  renderTag,
                  onChange,
                  insertTagToEditor,
                  onUpdate: newValue => {
                    editorRef.current?.setValue(newValue);
                  },
                });
              }}
            >
              {_l('测试')}
            </TestButton>
          )}
        </Title>
      )}
      {description && <div className="description">{description}</div>}
      {readOnly && !value && placeholder && <PlaceHolder>{placeholder}</PlaceHolder>}
      <Editor $readOnly={readOnly} ref={editorDomRef} />
      {error && !readOnly && (
        <Error>
          <Icon icon="error1" />
          {error.text}
        </Error>
      )}
    </Con>
  );
}

export default forwardRef<CodeEditHandle, CodeEditProps>(CodeEdit);

CodeEdit.propTypes = {
  control: shape({}),
  dialogWidth: number,
  dialogHeight: number,
  showTestButton: bool,
  mode: bool,
  type: string,
  title: string,
  value: string,
  placeholder: string,
  controls: arrayOf(shape({})),
  renderTag: func,
  onClick: func,
  onChange: func,
  insertTagToEditor: func,
};
