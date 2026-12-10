import React, { Fragment, useState } from 'react';
import _ from 'lodash';
import { arrayOf, func, shape, string } from 'prop-types';
import styled from 'styled-components';
import { Dropdown, Icon } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import { RECORD_COLOR_SHOW_TYPE } from 'worksheet/constants/enum';
import Checkbox from 'src/components/Form/DesktopForm/widgets/Checkbox';
import { getIconByType } from 'src/pages/widgetConfig/util';
import { SwitchStyle } from 'src/pages/worksheet/common/ViewConfig/components/style.jsx';
import AddCondition from 'src/pages/worksheet/common/WorkSheetFilter/components/AddCondition';
import type { FormControl } from 'src/utils/controlTypes';

const Wrap = styled.div`
  .line {
    width: 100%;
    height: 1px;
    background: var(--color-border-primary);
  }
`;
const Con = styled.div`
  .noData {
    .cover {
      padding-top: 60px;
      img {
        width: 100%;
        display: block;
      }
    }
    h6 {
      font-size: var(--font-2xl);
      font-weight: 500;
      color: var(--color-text-title);
      text-align: center;
      padding: 0;
      padding-top: var(--space-8);
      margin: 0;
    }
    .text {
      font-weight: 400;
      text-align: center;
      color: var(--color-text-tertiary);
      line-height: 20px;
      font-size: var(--font-sm);
      width: 80%;
      margin: var(--space-6) auto 0;
    }
  }
  .customAntSelect {
    margin-top: 10px;
    &.ant-select,
    & .ant-select {
      --ant-select-border-color: var(--color-border-primary) !important;
      --ant-select-background-color: var(--color-background-primary) !important;
    }
  }
  .customAntSelect:not(.ant-select-open):not(.ant-select-disabled).ant-select:hover,
  .customAntSelect:not(.ant-select-open):not(.ant-select-disabled) .ant-select:hover {
    --ant-select-background-color: inherit !important;
    --ant-select-border-color: var(--color-border-primary) !important;
  }
`;

const AddButton = styled.div`
  position: relative;
  width: 100%;
  height: 44px;
  line-height: 44px;
  background: var(--color-background-secondary);
  border-radius: var(--radius-sm);
  &:hover {
    background: var(--color-background-hover);
  }
`;

const SelectedControlCon = styled.div`
  width: 100%;
  border: 1px solid var(--color-border-secondary);
  border-radius: var(--radius-sm);
  display: flex;
  align-items: center;
  height: 36px;
  padding: 0 5px 0 14px;
  &:hover {
    border-color: var(--color-primary);
  }
  .controlTypeIcon {
    font-size: var(--font-lg);
    color: var(--color-text-secondary);
  }
  .controlName {
    margin-left: 10px;
    font-size: var(--font-md);
    color: var(--color-text-title);
  }
  .endIcon {
    .icon {
      font-size: var(--font-sm);
      color: var(--color-text-tertiary);
    }
    .removeIcon {
      display: none;
    }
  }
  &:hover {
    .dropDownIcon {
      display: none;
    }
    .removeIcon {
      display: inline-block;
    }
  }
`;

function typesInclude(types: number[] = [], control: FormControl = {}) {
  return _.includes(types, control.type) || (control.type === 30 && _.includes(types, control.sourceControlType));
}

function SelectControl({ value, controls = [], onChange, onClear }: {
  value?: string | undefined;
  controls?: FormControl[] | undefined;
  onChange(control: FormControl): void;
  onClear?(): void;
}) {
  const selectedControl = _.find(controls, { controlId: value });
  return (
    <AddCondition
      columns={controls.filter((c: FormControl) => typesInclude([9, 11], c) && c.controlId!.length === 24)}
      onAdd={onChange}
      style={{
        width: '440px',
      }}
      offset={[0, 0]}
      classNamePopup="addControlDrop"
      comp={() => (
        <SelectedControlCon>
          <Icon icon={getIconByType(selectedControl!.type)} className="controlTypeIcon" />
          <div className="controlName ellipsis">{selectedControl!.controlName}</div>
          <div className="flex"></div>
          <div className="endIcon">
            <Icon
              icon="cancel"
              className="removeIcon"
              onClick={e => {
                e.stopPropagation();
                onClear!();
              }}
            />
            <Icon icon="arrow-down-border" className="dropDownIcon" />
          </div>
        </SelectedControlCon>
      )}
    />
  );
}

SelectControl.propTypes = {
  value: string,
  controls: arrayOf(shape({})),
  onChange: func,
};

const SelectColorShowTypeCon = styled.div`
  margin-top: 14px;
  > span {
    position: relative;
    display: inline-flex;
    border-radius: var(--radius-sm);
    margin-right: var(--space-4);
    width: 78px;
    height: 36px;
    justify-content: center;
    align-items: center;
    font-size: var(--font-md);
    color: var(--color-text-title);
    font-weight: bold;
    cursor: pointer;
    .selected {
      position: absolute;
      color: var(--color-error);
      font-size: var(--font-xl);
      right: -9px;
      top: -9px;
      border-radius: var(--radius-circle);
      background: var(--color-background-primary);
    }
    &.type-0 {
      border: 1px solid var(--color-border-secondary);
      &:before {
        position: absolute;
        content: '';
        width: 4px;
        left: 0;
        top: 0px;
        bottom: 0px;
        background: var(--color-error);
        border-radius: var(--radius-sm);
      }
    }
    &.type-1 {
      background: var(--color-error-bg);
      &:before {
        position: absolute;
        content: '';
        width: 4px;
        left: 0;
        top: 0px;
        bottom: 0px;
        background: var(--color-error);
        border-radius: var(--radius-sm);
      }
    }
    &.type-2 {
      background: var(--color-error-bg);
    }
  }
`;

function SelectColorShowType(props: ApiPayload) {
  const { value, onChange } = props;
  return (
    <SelectColorShowTypeCon>
      {Object.keys(RECORD_COLOR_SHOW_TYPE).map((showType, i) => (
        <span
          className={`type-${RECORD_COLOR_SHOW_TYPE[showType as keyof typeof RECORD_COLOR_SHOW_TYPE]}`}
          key={i}
          onClick={() => onChange(RECORD_COLOR_SHOW_TYPE[showType as keyof typeof RECORD_COLOR_SHOW_TYPE])}
        >
          Aa
          {value === RECORD_COLOR_SHOW_TYPE[showType as keyof typeof RECORD_COLOR_SHOW_TYPE] && <Icon icon="check_circle" className="selected" />}
        </span>
      ))}
    </SelectColorShowTypeCon>
  );
}

SelectColorShowType.propTypes = {
  value: string,
  onChange: func,
};

function RecordColor(params: ApiPayload) {
  const {
    worksheetControls = [],
    view = {},
    onChange,
  }: { worksheetControls: FormControl[]; [key: string]: any } = params;
  const { advancedSetting = {} } = view;
  const { colorid, coloritems, colortype } = advancedSetting;

  const updateAdvancedSetting = (data: ApiPayload) => {
    onChange(data);
  };

  const filteredControls = worksheetControls.filter((c: FormControl) => typesInclude([9, 11], c));
  const selectedControl = _.find(filteredControls, { controlId: colorid });
  return (
    <Con>
      <div className="textSecondary mTop20">{_l('使用单选项为记录标记颜色')}</div>
      {selectedControl ? (
        <div className="hasData">
          <div className="Font13 Bold mTop16 mBottom8 valignWrapper">
            {_l('字段')}
            {selectedControl && selectedControl.enumDefault2 !== 1 && (
              <Tooltip className="mLeft6" title={_l('当前选择的字段未启用颜色')}>
                <Icon icon="error1" className="Font16" style={{ color: 'var(--color-warning)' }} />
              </Tooltip>
            )}
          </div>
          <SelectControl
            value={colorid}
            controls={worksheetControls.filter(
              (c: FormControl) => typesInclude([9, 10, 11], c) && c.controlId!.length === 24,
            )}
            onChange={(newSelectedControl: { controlId?: ApiPayload }) => {
              updateAdvancedSetting({
                colorid: newSelectedControl.controlId,
                coloritems: '',
                colortype: '0',
              });
            }}
            onClear={() => {
              updateAdvancedSetting({
                colorid: '',
                coloritems: '',
                colortype: '',
              });
            }}
          />
          <div className="Font13 Bold mTop24 mBottom8">{_l('显示项')}</div>
          <Dropdown
            border
            className="w100"
            data={[
              { text: _l('全部'), value: 0 },
              { text: _l('显示指定项'), value: 1 },
            ]}
            value={!coloritems ? 0 : 1}
            onChange={newValue => {
              updateAdvancedSetting({
                coloritems: newValue === 1 ? '[]' : '',
              });
            }}
          />
          {!!coloritems && (
            <Checkbox
              {...{
                ...selectedControl,
                advancedSetting: { ...selectedControl.advancedSetting, allowadd: '0', checktype: '1' },
                options: selectedControl.options!.map(o => {
                  return { ...o, hide: false }; //视图 记录显示项配置不隐藏选项
                }),
              }}
              default={undefined}
              fromFilter
              isFocus
              className="optionsSelect mTop14"
              dropdownClassName="scrollInTable withIsEmpty"
              value={coloritems}
              onChange={(newValue: ApiPayload) => {
                updateAdvancedSetting({
                  coloritems: newValue,
                });
              }}
            />
          )}
          {!['5', '7'].includes(String(view.viewType)) && (
            <Fragment>
              <div className="Font13 Bold mTop24 mBottom8">{_l('显示方式')}</div>
              <SelectColorShowType
                value={colortype}
                onChange={(newValue: ApiPayload) => {
                  updateAdvancedSetting({
                    colortype: newValue,
                  });
                }}
              />
            </Fragment>
          )}
        </div>
      ) : (
        <AddCondition
          columns={worksheetControls.filter((c: FormControl) => typesInclude([9, 11], c) && c.controlId!.length === 24)}
          onAdd={newSelectedControl => {
            updateAdvancedSetting({
              colorid: newSelectedControl.controlId,
              coloritems: '',
              colortype: '0',
            });
          }}
          style={{
            width: '440px',
          }}
          popupAlign={{
            points: ['tc', 'bc'],
            overflow: {
              adjustX: true,
              adjustY: true,
            },
          }}
          classNamePopup="addControlDrop"
          comp={() => (
            <AddButton className="mTop4 Bold Font13 colorPrimary TxtCenter">
              <Icon icon="add" className="Font16 mRight5" />
              {_l('选择字段')}
            </AddButton>
          )}
        />
      )}
    </Con>
  );
}

export default function (props: ApiPayload) {
  const { updateCurrentView, view, appId } = props;
  const [openList, setState] = useState(['record', 'control']);
  const tabName = _l('颜色');

  const renderHead = (key: string) => {
    return (
      <div
        className="headerCon Hand mTop24"
        onClick={() => {
          setState(openList.includes(key) ? openList.filter(o => o !== key) : openList.concat(key));
        }}
      >
        <Icon icon={openList.includes(key) ? 'arrow-down' : 'arrow-right-tip'} className="Font14 textTertiary" />
        <span className="Font15 Bold mLeft10">{key === 'control' ? _l('字段') : _l('记录')}</span>
      </div>
    );
  };

  const onChangeControlByKey = (key: string) => {
    updateCurrentView({
      ...view,
      appId,
      advancedSetting: {
        [key]: _.get(view, `advancedSetting.${key}`) === '1' ? '' : '1',
      },
      editAdKeys: [key],
      editAttrs: ['advancedSetting'],
    });
  };

  return (
    <Wrap>
      <div className="viewSetTitle">{tabName}</div>
      {renderHead('record')}
      {openList.includes('record') && (
        <RecordColor
          {...props}
          onChange={(data: ApiPayload) => {
            updateCurrentView({
              ...view,
              appId,
              advancedSetting: data,
              editAdKeys: Object.keys(data),
              editAttrs: ['advancedSetting'],
            });
          }}
        />
      )}
      {/* 支持的视图：表格、看板、画廊、层级、详情、地图视图 */}
      {['0', '1', '3', '2', '6', '8'].includes(String(view.viewType)) && (
        <React.Fragment>
          <div className="line mTop24"></div>
          {renderHead('control')}
          {openList.includes('control') && (
            <div className="mTop10">
              <div className="textSecondary mTop20">{_l('显示字段配置中的样式')}</div>
              <SwitchStyle>
                <Icon
                  icon={_.get(view, 'advancedSetting.controlstyle') === '1' ? 'ic_toggle_on' : 'ic_toggle_off'}
                  className="Font28 Hand"
                  onClick={() => {
                    onChangeControlByKey('controlstyle');
                  }}
                />
                <div
                  className="switchText InlineBlock Normal mLeft12 mTop8 Hand"
                  onClick={() => {
                    onChangeControlByKey('controlstyle');
                  }}
                >
                  {_l('在PC端显示')}
                </div>
              </SwitchStyle>
              <br />
              {_.get(view, 'advancedSetting.hierarchyViewType') !== '3' && (
                <SwitchStyle>
                  <Icon
                    icon={_.get(view, 'advancedSetting.controlstyleapp') === '1' ? 'ic_toggle_on' : 'ic_toggle_off'}
                    className="Font28 Hand"
                    onClick={() => {
                      onChangeControlByKey('controlstyleapp');
                    }}
                  />
                  <div
                    className="switchText InlineBlock Normal mLeft12 mTop8 Hand"
                    onClick={() => {
                      onChangeControlByKey('controlstyleapp');
                    }}
                  >
                    {_l('在移动端显示')}
                  </div>
                </SwitchStyle>
              )}
            </div>
          )}
        </React.Fragment>
      )}
    </Wrap>
  );
}
