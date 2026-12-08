import React from 'react';
import { Select } from 'antd';
import cx from 'classnames';
import _ from 'lodash';
import styled from 'styled-components';
import { Icon } from 'ming-ui';
import { SYS } from 'src/pages/widgetConfig/config/widget';
import { getIconByType } from 'src/pages/widgetConfig/util';
import AddControlDiaLog from 'src/pages/worksheet/common/ViewConfig/components/SelectStartOrEndControl/AddControlDiaLog';
import type { FormControl } from 'src/utils/controlTypes';

const DropDownSetChoose = styled.div`
  position: relative;
  .Red {
    position: absolute;
    left: 10px;
    top: 8px;
  }
  .dropDropDownSet {
    width: 100%;
    &.ant-select,
    & .ant-select {
      --ant-select-border-radius: var(--radius-sm) !important;
    }
    .ant-select-content {
      height: 36px !important;
      line-height: 36px !important;
      font-size: var(--font-sm) !important;
      .ant-select-selection-item,
      .ant-select-content-value {
        line-height: 36px !important;
        font-size: var(--font-sm) !important;
      }
    }
    &.isDelete {
      &.ant-select,
      & .ant-select {
        --ant-select-border-color: var(--color-error) !important;
      }
      .ant-select-content {
        opacity: 0;
        z-index: 1;
      }
    }
  }
  li {
    .itemText {
      padding-left: 10px;
    }
    &:hover {
      .itemText {
        color: var(--color-white);
      }
    }
  }
`;
// dropdown
export interface DropDownSetState {
  visible: boolean;
}

export default class DropDownSet extends React.Component<any, DropDownSetState> {
  constructor(props: object) {
    super(props);
    this.state = {
      visible: false,
    };
  }
  override render() {
    const {
      className,
      view,
      handleChange,
      txt,
      title,
      key,
      notFoundContent,
      addTxt,
      canAddControl,
      controls,
      addName,
      worksheetId,
      updateWorksheetControls,
      invalidValueText = _l('该字段已删除'),
    } = this.props;
    const { controlList = [] }: { controlList?: FormControl[] } = this.props;
    const { visible } = this.state;
    const setDataId = this.props['setDataId'] || _.get(view, ['advancedSetting', key]);
    let controlData = controlList.find(it => it.controlId === setDataId);
    let isDelete = setDataId && !controlData;
    return (
      <div className={className}>
        <div className="title Font13 bold">{title}</div>
        <div className="settingContent">
          <p className="mTop6 mBottom8 textSecondary viewSetText">{txt}</p>
          <DropDownSetChoose>
            <Select
              className={cx('dropDropDownSet', { isDelete })}
              optionLabelProp="label"
              placeholder={_l('请选择')}
              value={[setDataId]}
              suffixIcon={<Icon icon="arrow-down-border Font14" />}
              allowClear={setDataId}
              classNames={{ popup: { root: 'dropConOption' } }}
              onChange={value => {
                if (value === setDataId) {
                  return;
                }

                if ((value as unknown) === 'add') {
                  this.setState({
                    visible: true,
                  });
                  return;
                }

                handleChange(value);
              }}
              notFoundContent={notFoundContent || _l('当前工作表中没有可选字段，请先去添加一个')}
            >
              {controlList.map((item, i) => {
                const labelNode = (
                  <div className="">
                    <i className={cx('icon textTertiary mRight5 Font13', 'icon-' + getIconByType(item.type))}></i>
                    {item.controlName}
                  </div>
                );
                return (
                  <Select.Option value={item.controlId} key={i} label={labelNode} className="select_drop">
                    {labelNode}
                  </Select.Option>
                );
              })}
              {canAddControl && (
                <Select.Option className="addControl" value={'add'}>
                  <Icon icon="plus" className="mRight12 Font16" />
                  {addTxt}
                </Select.Option>
              )}
            </Select>
            {isDelete && <span className="Red">{invalidValueText}</span>}
          </DropDownSetChoose>
        </div>
        {visible && (
          <AddControlDiaLog
            visible={visible}
            setVisible={() => {
              this.setState({
                visible: false,
              });
            }}
            type={36}
            controls={controls}
            onAdd={(data: FormControl[]) => {
              let sys = controls.filter((o: FormControl) => SYS.includes(o.controlId!));
              updateWorksheetControls(data.concat(sys));
            }}
            onChange={handleChange}
            addName={addName}
            title={_l('添加检查项字段')}
            enumType={'SWITCH'}
            worksheetId={worksheetId}
          />
        )}
      </div>
    );
  }
}
