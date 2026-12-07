import { Fragment } from 'react';
import cx from 'classnames';
import _ from 'lodash';
import styled from 'styled-components';
import { v4 as uuidv4, validate } from 'uuid';
import { Dropdown, Icon } from 'ming-ui';
import { ACTION_ID, FIELD_TYPE_LIST } from '../../../enum';
import SingleControlValue from '../SingleControlValue';

const List = styled.div`
  .w120 {
    width: 120px;
  }
  .w160 {
    width: 160px;
  }
  .w265 {
    width: 265px;
  }
  .w45 {
    width: 45px;
  }
  .fieldName {
    padding: 5px var(--space-3);
    border-radius: var(--radius-sm);
    border: 1px solid var(--color-border-tertiary);
    height: 36px;
    line-height: 36px;
    font-size: var(--font-sm);
    &:focus {
      border-color: var(--color-primary);
    }
  }
  .fieldDelBtn {
    cursor: pointer;
    &:not(.disabled):hover {
      color: var(--color-error-text) !important;
    }
  }
  .startConditionWrap.actionFields {
    width: 752px;
  }
`;

type LoopControl = {
  controlId: string;
  controlName?: string;
  type?: number;
  desc?: string;
  processVariableType?: number;
  workflowDefaultValue?: string;
  attribute?: number;
  [key: string]: unknown;
};
type LoopData = {
  controls: LoopControl[];
  fields: LoopControl[];
  triggerId?: string | number | undefined;
  actionId?: string | undefined;
  formulaMap?: any;
};
type LoopProps = {
  companyId?: string | undefined;
  processId?: string | undefined;
  relationId?: string | undefined;
  selectNodeId?: string | undefined;
  data: Partial<LoopData>;
  updateSource: (source: { controls: LoopControl[] }) => void;
  isFirstNode?: boolean | undefined;
};

export default (props: LoopProps) => {
  const { companyId, processId, relationId, selectNodeId, data, updateSource, isFirstNode } = props;

  const updateItem = (controlId: string, key: string, value: unknown) => {
    updateSource({
      controls: data.controls!.map(o => {
        if (o.controlId === controlId) {
          o[key] = value;
        }

        return o;
      }),
    });
  };

  return (
    <Fragment>
      <div className="Font13 bold">{_l('参数设置')}</div>
      <div className="Font13 mTop5 textSecondary">
        {_.includes([data.triggerId, data.actionId], ACTION_ID.CONDITION_LOOP)
          ? _l('定义循环中使用的参数，每次循环可以使用前一次循环中更新的参数值。“index”参数每次循环后自动加1。')
          : _l(
              '定义循环中使用的参数，每次循环可以使用前一次循环中更新的参数值。“start”参数每次循环自动增加“step”的值。',
            )}
      </div>

      <List className="mTop15">
        <div className="flexRow">
          <div className="w120">{_l('参数类型')}</div>
          <div className="flex mLeft10">{_l('参数名称')}</div>
          <div className="w160 mLeft10">{_l('说明')}</div>
          <div className="w265 mLeft10">{isFirstNode ? _l('默认值') : _l('参数值')}</div>
          {isFirstNode && <div className="w45 mLeft10"></div>}
        </div>
        {data[isFirstNode ? 'controls' : 'fields']!.map((item, index: number) => {
          const isDisabled = item.processVariableType === 3 || !isFirstNode;

          return (
            <div key={index} className="flexRow mTop4 relative">
              <Dropdown
                className="w120 mTop8"
                menuStyle={{ width: '100%' }}
                data={FIELD_TYPE_LIST.filter(o => _.includes([2, 6, 16, 26, 27, 48], o.value))}
                value={item.type}
                disabled={isDisabled || !validate(item.controlId)}
                border
                onChange={value => updateItem(item.controlId, 'type', value)}
              />
              <input
                name="loopProcessParameters1"
                autoComplete="off"
                type="text"
                className="mLeft10 fieldName flex mTop8 minWidth0"
                disabled={isDisabled}
                value={item.controlName}
                onChange={e => updateItem(item.controlId, 'controlName', e.target.value)}
                onBlur={e => {
                  let value = e.target.value.trim();

                  if (value && !/^[a-zA-Z]{1}/.test(value)) {
                    value = 'loop' + value;
                  }

                  if (
                    value &&
                    data.controls!.find(o => value && o.controlName === value && o.controlId !== item.controlId)
                  ) {
                    value =
                      value +
                      Math.floor(Math.random() * 10000)
                        .toString()
                        .padStart(4, '0');
                  }

                  updateItem(item.controlId, 'controlName', value);
                }}
              />
              <input
                name="loopProcessParameters2"
                autoComplete="off"
                type="text"
                className="mLeft10 fieldName w160 mTop8"
                disabled={isDisabled}
                placeholder={_l('请输入说明')}
                value={item.desc}
                maxLength={64}
                onChange={e => updateItem(item.controlId, 'desc', e.target.value)}
                onBlur={e => updateItem(item.controlId, 'desc', e.target.value.trim())}
              />

              {!isFirstNode ? (
                <div className="mLeft10 w265">
                  <SingleControlValue
                    companyId={companyId}
                    processId={processId}
                    relationId={relationId}
                    selectNodeId={selectNodeId}
                    controls={data.controls!}
                    formulaMap={data.formulaMap}
                    fields={data.fields!}
                    updateSource={updateSource}
                    item={item}
                    i={index}
                    moreNodesMenuStyle={{ marginLeft: -83, width: 227 }}
                  />
                </div>
              ) : (
                <Fragment>
                  <input
                    name="loopProcessParameters3"
                    autoComplete="off"
                    type="text"
                    className="mLeft10 fieldName w265 mTop8"
                    disabled={item.type !== 6}
                    placeholder={item.type !== 6 ? '' : _l('请输入默认值')}
                    value={item.workflowDefaultValue}
                    onChange={e => updateItem(item.controlId, 'workflowDefaultValue', e.target.value)}
                    onBlur={e => updateItem(item.controlId, 'workflowDefaultValue', e.target.value.trim())}
                  />
                  <div className="mLeft10 w45 flexRow mTop8 Font16 alignItemsCenter">
                    <Icon
                      icon={item.attribute === 1 ? 'ic_title' : 'title'}
                      className={cx('textSecondary hoverColorPrimary pointer', { colorPrimary: item.attribute === 1 })}
                      onClick={() => {
                        updateSource({
                          controls: data.controls!.map(o => {
                            o.attribute = o.controlId === item.controlId ? 1 : 0;
                            return o;
                          }),
                        });
                      }}
                    />
                    <Icon
                      icon="trash"
                      className={cx('mLeft10 textSecondary fieldDelBtn', { 'disabled Alpha5': isDisabled })}
                      onClick={() => {
                        if (item.processVariableType !== 3) {
                          updateSource({ controls: data.controls!.filter(o => o.controlId !== item.controlId) });
                        }
                      }}
                    />
                  </div>
                </Fragment>
              )}
            </div>
          );
        })}
      </List>

      {isFirstNode && (
        <div className="mTop10">
          <span
            className="hoverColorPrimaryDark pointer colorPrimary"
            onClick={() =>
              updateSource({
                controls: data.controls!.concat({
                  controlId: uuidv4(),
                  controlName: '',
                  type: 2,
                  desc: '',
                  workflowDefaultValue: '',
                  attribute: 0,
                }),
              })
            }
          >
            + {_l('新参数')}
          </span>
        </div>
      )}
    </Fragment>
  );
};
