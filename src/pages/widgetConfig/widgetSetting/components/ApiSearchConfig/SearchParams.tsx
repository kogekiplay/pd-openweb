import { Fragment } from 'react';
import cx from 'classnames';
import _ from 'lodash';
import styled from 'styled-components';
import { ROW_ID_CONTROL } from 'src/pages/widgetConfig/config/widget';
import { getAdvanceSetting, handleAdvancedSettingChange } from 'src/pages/widgetConfig/util/setting';
import type { FormControl } from 'src/utils/controlTypes';
import DynamicDefaultValue from '../DynamicDefaultValue';

type RequestControl = FormControl & { child?: RequestControl[]; alias?: string; desc?: string };

const ControlWrap = styled.div`
  .childWrap {
    margin-top: 15px;
    & > div:nth-child(2) {
      margin-top: 9px;
    }
    &.isChild {
      margin-top: var(--space-2);
      padding: var(--space-2) 0 var(--space-2) var(--space-5);
      border-left: 3px solid var(--color-background-disabled);
    }
    .settingItemTitle {
      display: none;
    }
    .cm-placeholder {
      color: var(--color-text-placeholder);
      font-size: var(--font-md);
      line-height: 27px;
      /* CM5 的 placeholder 是独立的绝对定位元素、要自己补左内边距；
       CM6 的 .cm-placeholder 在 .cm-line 里，已经继承了那 10px，删掉以免翻倍 */
    }
    .fieldList li {
      ${props => (props.fromOperationFlow ? 'max-width: 100%;' : '')}
    }
  }
`;

export default function SearchParams(props: { allControls?: FormControl[]; [prop: string]: any }) {
  const {
    requestControls = [],
    data = {},
    allControls = [],
    onChange,
    fromOperationFlow,
  }: { allControls?: FormControl[]; [key: string]: any } = props;
  const requestmap = getAdvanceSetting(data, 'requestmap') || [];

  // 获取对象数组本身选择的子表或关联记录控件
  const getParentControl = (item: RequestControl) => {
    if (!item.dataSource) return {};
    const { defsource } = _.find(requestmap, i => i.id === item.dataSource) || {};
    if (!defsource) return {};
    const cid = (JSON.parse(defsource || '[]')[0] || {}).cid;
    return _.find(props.allControls || [], i => i.controlId === cid) || {};
  };

  const renderItem = (item: RequestControl) => {
    const isChild = item.dataSource;
    const mapItem = _.find(requestmap, i => i.id === item.controlId) || {};
    const filterAllControls =
      item.type === 27 ? allControls.filter(i => i.type === 27) : allControls.concat(ROW_ID_CONTROL);
    const isSearch = (data.type === 50 && data.enumDefault === 2) || data.type === 43;
    return (
      <div className={cx('childWrap', { isChild })}>
        <div className="controlLabel ellipsis">
          {item.required && (
            <div
              className="Absolute"
              style={{ left: `${isChild ? '12px' : '-6px'}`, marginTop: '1px', color: 'var(--color-error-text)' }}
            >
              *
            </div>
          )}
          {item.controlName}
          {item.alias && <span className="textTertiary">（{item.alias}）</span>}
        </div>
        <DynamicDefaultValue
          from={data.type === 43 ? 3 : 2} // 为了异化默认值其他字段配置
          {..._.pick(props, ['globalSheetInfo', 'titleControl', 'fromCustomEventApi'])}
          allControls={filterAllControls.filter(_.identity)}
          data={{
            ...handleAdvancedSettingChange(item, {
              defsource: mapItem.defsource || '',
              defaulttype: '',
            }),
            enumDefault: _.includes([26, 27], item.type) ? 1 : item.enumDefault,
            isSearch,
          }}
          propFiledVisible={_.includes([15, 16, 26], item.type) ? false : !isSearch}
          hideSearchAndFun={true}
          parentControl={getParentControl(item)}
          onChange={newData => {
            const { defsource } = getAdvanceSetting(newData);
            const newRequestMap = requestmap.map(i =>
              i.id === item.controlId ? Object.assign({}, i, { defsource }) : i,
            );
            onChange(
              handleAdvancedSettingChange(data, {
                requestmap: newRequestMap.length ? JSON.stringify(newRequestMap) : '',
              }),
            );
          }}
        />
        {item.desc && <span className="textTertiary Font12 mTop5 InlineBlock WordBreak">{item.desc}</span>}
      </div>
    );
  };

  return (
    <ControlWrap fromOperationFlow={fromOperationFlow}>
      {requestControls.map((item: RequestControl, index: number) => {
        const hasValue = _.get(
          _.find(requestmap, i => i.id === item.controlId),
          'defsource',
        );
        return (
          <Fragment key={index}>
            {renderItem(item)}
            {item.child && hasValue && <div className="childContent">{item.child.map((c: RequestControl) => renderItem(c))}</div>}
          </Fragment>
        );
      })}
    </ControlWrap>
  );
}
