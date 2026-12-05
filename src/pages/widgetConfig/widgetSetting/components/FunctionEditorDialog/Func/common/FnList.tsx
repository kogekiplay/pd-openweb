import { Collapse } from 'antd';
// import 'antd/lib/collapse/style/index.css';

import _ from 'lodash';
import { func, string } from 'prop-types';
import styled from 'styled-components';
import { SearchFn } from 'src/pages/widgetConfig/util';
import { emitter } from 'src/utils/common';
import type { FormControl } from 'src/utils/controlTypes';
import { functionDetails, functionTypes, getFunctionDescription } from '../functionHelp';

const ExpandIcon = styled.i<{ isActive?: boolean | undefined }>`
  display: inline-block;
  margin-top: -2px;
  font-size: var(--font-lg);
  color: var(--color-text-tertiary);
  vertical-align: middle !important;
  transform: ${({ isActive }) => `rotate(${isActive ? 0 : -90}deg)`};
`;

const Con = styled.div`
  padding: 10px 0;
  .ant-collapse,
  .ant-collapse-borderless {
    background-color: transparent !important;
  }
  .fnTitle {
    font-weight: bold;
    color: var(--color-text-primary);
  }
  .ant-collapse-header {
    padding: var(--space-3) 14px !important;
  }
  .ant-collapse > .ant-collapse-item > .ant-collapse-header .ant-collapse-arrow {
    margin-right: var(--space-1);
    vertical-align: middle;
  }
  .fnItem {
    font-size: var(--font-sm);
    cursor: pointer;
    padding: 5px 35px !important;
    .fn {
      font-weight: 500;
    }
    .fnName {
      font-size: var(--font-xs);
      color: var(--color-text-secondary);
      cursor: pointer;
    }
    &:hover {
      background: var(--color-background-hover);
    }
  }
  .ant-collapse-item {
    border-bottom: none !important;
  }
  .ant-collapse-arrow {
    top: 15px !important;
    padding: 0px !important;
    left: 14px !important;
  }
  .ant-collapse-body {
    padding: 0px !important;
  }
`;

// 控件不支持的函数计算类型
const fnFilterByControl = (fnName: string, control: FormControl | undefined) => {
  // 公式函数不支持当前时间
  if (fnName === 'DATENOW' && _.get(control, 'type') === 53) return false;
  return true;
};

const commonly = {
  name: _l('常用函数'),
  type: 'commonly',
  functions: ['IF', 'CONCAT', 'AVERAGE', 'SUM', 'NETWORKDAY', 'DATEADD', 'DATEIF'],
};

interface FnListProps {
  keywords?: string | undefined;
  insertFn?: ((name: string) => void) | undefined;
  control?: FormControl | undefined;
}
export default function FnList({ keywords = '', insertFn = () => {}, control }: FnListProps) {
  const events = window.emitter ?? emitter;
  const functionNames = Object.keys(functionDetails);
  let types = Object.keys(functionTypes);

  if (keywords) {
    types = types.filter(type =>
      _.find(
        functionNames,
        fnName =>
          fnFilterByControl(fnName, control) &&
          getFunctionDescription(fnName)?.type === type &&
          (SearchFn(keywords, fnName) || SearchFn(keywords, getFunctionDescription(fnName)?.name)),
      ),
    );
  }

  let functionListOfTypes = types.map(type => ({
    name: functionTypes[type] ?? '',
    type,
    functions: functionNames.filter(
      fnName =>
        fnFilterByControl(fnName, control) &&
        getFunctionDescription(fnName)?.type === type &&
        (!keywords || SearchFn(keywords, fnName) || SearchFn(keywords, getFunctionDescription(fnName)?.name)),
    ),
  }));

  if (!keywords && commonly.functions.length) {
    functionListOfTypes = [commonly].concat(functionListOfTypes);
  }

  return (
    <Con>
      <Collapse
        defaultActiveKey="commonly"
        bordered={false}
        expandIcon={({ isActive }) => (
          <span>
            <ExpandIcon isActive={isActive} className="icon icon-worksheet_fall" />
          </span>
        )}
        {...(keywords
          ? {
              activeKey: types,
            }
          : {})}
      >
        {functionListOfTypes.map(item => (
          <Collapse.Panel key={item.type} header={<span className="fnTitle">{item.name}</span>}>
            {item.functions.map((fnName, j) => (
              <div
                className="fnItem"
                key={j}
                onClick={() => {
                  events.emit('FUNCTIONEDITOR_ACTIVE_FN', fnName);
                  insertFn(fnName);
                }}
                onMouseEnter={() => {
                  events.emit('FUNCTIONEDITOR_FOCUS_FN', fnName);
                }}
                onMouseLeave={() => {
                  events.emit('FUNCTIONEDITOR_BLUR_FN', fnName);
                }}
              >
                <div className="fn">{fnName}</div>
                <div className="fnName">{getFunctionDescription(fnName)?.name}</div>
              </div>
            ))}
          </Collapse.Panel>
        ))}
      </Collapse>
    </Con>
  );
}

FnList.propTypes = {
  keywords: string,
  insertFn: func,
};
