import React, { useEffect, useState } from 'react';
import { string } from 'prop-types';
import styled from 'styled-components';
import { emitter } from 'src/utils/common';
import { getFunctionDescription } from '../functionHelp';

const Con = styled.div`
  height: 100%;
  padding: var(--space-4) 0 0;
  font-size: var(--font-sm);
  line-height: 24px;
  overflow: auto;
  .fn {
    font-size: 17px;
    font-weight: 500;
  }
  .grey,
  g {
    color: var(--color-text-secondary);
  }
  .green {
    color: var(--color-success-text);
  }
  .control {
    display: inline-block;
    margin: 0 var(--space-1);
    height: 24px;
    line-height: 22px;
    color: var(--color-primary-text);
    padding: 0 var(--space-2);
    border-radius: var(--radius-pill);
    border: 1px solid var(--color-primary-transparent);
    background: var(--color-primary-transparent);
    font-weight: 500;
  }
  ul {
    list-style: inside;
    li {
      list-style: inherit;
      margin: 5px 0;
    }
  }
`;

const Des = styled.div`
  margin-top: var(--space-1);
  font-size: var(--font-xs);
  color: var(--color-text-secondary);
  bb {
    font-size: var(--font-md) !important;
  }
  bb,
  b {
    font-weight: 500;
    color: var(--color-text-title);
    margin: 6px 0 var(--space-1);
    display: inline-block;
  }
`;

function beautify(content: string) {
  return content
    .replace(/(\w+)\(/g, '<span class="green">$1</span>(')
    .replace(/\$([\w\u4e00-\u9fa5]+)\$/g, '<span class="control">$1</span>');
}

export default function Tip(props: { type?: string | undefined }) {
  const { type } = props;
  const [hoverFn, setHoverFn] = useState<string | undefined>();
  const [activeFn, setActiveFn] = useState<string | undefined>();
  const visibleFn = hoverFn || activeFn;
  const fn = getFunctionDescription(visibleFn);

  function handleEnter(fnKey: unknown) {
    if (typeof fnKey === 'string') setHoverFn(fnKey);
  }

  function handleLeave() {
    setHoverFn(activeFn);
  }

  function handleClick(fnKey: unknown) {
    if (typeof fnKey === 'string') setActiveFn(fnKey);
  }

  function clear() {
    setHoverFn(undefined);
    setActiveFn(undefined);
  }

  useEffect(() => {
    const events = window.emitter ?? emitter;
    events.addListener('FUNCTIONEDITOR_FOCUS_FN', handleEnter);
    events.addListener('FUNCTIONEDITOR_BLUR_FN', handleLeave);
    events.addListener('FUNCTIONEDITOR_ACTIVE_FN', handleClick);
    events.addListener('FUNCTIONEDITOR_CLEAR', clear);
    return () => {
      events.removeListener('FUNCTIONEDITOR_FOCUS_FN', handleEnter);
      events.removeListener('FUNCTIONEDITOR_BLUR_FN', handleLeave);
      events.removeListener('FUNCTIONEDITOR_ACTIVE_FN', handleClick);
      events.removeListener('FUNCTIONEDITOR_CLEAR', clear);
    };
  }, []);
  return (
    <Con>
      {type === 'javascript' ? (
        <ul>
          <li>{_l('请在函数头部定义变量接受字段动态值')}</li>
          <li>{_l('自定义函数指采用 JavaScript 代码来实现函数，函数体需要返回一个值')}</li>
          <li>{_l('自定义函数采用异步更新，函数独立线程运行不会阻塞 UI')}</li>
          <li>{_l('函数 1 秒内没有返回结果将被主动终止')}</li>
        </ul>
      ) : (
        <React.Fragment>
          {!visibleFn && (
            <ul>
              <b>{_l('请填写函数、参数和运算符进行运算；函数和字段可从左侧面板选择或直接输入')}</b>
              <li>
                <span
                  dangerouslySetInnerHTML={{
                    __html: beautify(_l('公式编辑示例：NETWORKDAYS($开始时间$, $结束$)')),
                  }}
                />
              </li>
              <li>
                {_l('将选项等复杂字段作为文本使用时请使用STRING函数，比如')}
                <span
                  dangerouslySetInnerHTML={{
                    __html: beautify(_l('STRING($单选$)')),
                  }}
                />
              </li>
            </ul>
          )}
          {visibleFn && fn && (
            <div>
              <div className="fn">{visibleFn}</div>
              <div className="grey">{fn.title}</div>
              <ul>
                <Des
                  dangerouslySetInnerHTML={{
                    __html: beautify(fn.des || ''),
                  }}
                />
              </ul>
            </div>
          )}
        </React.Fragment>
      )}
    </Con>
  );
}

Tip.propTypes = {
  type: string,
};
