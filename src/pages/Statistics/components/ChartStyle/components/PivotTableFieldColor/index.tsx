import { Component } from 'react';
import { Dropdown, Menu, Select } from 'antd';
import cx from 'classnames';
import _ from 'lodash';
import styled from 'styled-components';
import { Icon } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import RuleColor from '../Color/RuleColor';
import DataBarColor from './DataBarColor';

const AddLine = styled.div`
  color: var(--color-primary);
  &:hover {
    color: var(--color-link-hover);
  }
`;

const EntranceWrapper = styled.div`
  border: 1px solid var(--color-border-primary);
  border-radius: var(--radius-sm);
  height: 30px;
  background-color: var(--color-background-primary);
  position: relative;
  &.ruleIcon {
    width: 30px;
    margin-left: 5px;
    justify-content: center;
    &:hover {
      background-color: var(--color-background-hover);
    }
    .icon-cancel:hover {
      color: var(--color-primary) !important;
    }
  }
  &:hover {
    .close {
      display: block;
    }
  }
  .close {
    position: absolute;
    right: -6px;
    top: -6px;
    display: none;
  }
`;

const ColorRuleItem = styled.div`
  position: relative;
  &:hover .deleteColorRule {
    display: block;
  }
  .deleteColorRule {
    position: absolute;
    top: 0;
    left: -37px;
    padding: 7px;
    display: none;
    &:hover {
      color: var(--color-primary-text) !important;
      display: block;
    }
  }
`;

export default class PivotTableFieldColor extends Component<any, any> {
  constructor(props: ApiPayload) {
    super(props);
    this.state = {
      editControlId: null,
      applyType: null,
      dataBarColorModalVisible: false,
      ruleColorModalVisible: false,
    };
  }
  renderDataBarModal() {
    const { dataBarColorModalVisible, editControlId, applyType } = this.state;
    const { onChangeDisplayValue, currentReport } = this.props;
    const { displaySetup } = currentReport;
    const { colorRules = [] } = displaySetup;
    const colorRule = _.find(colorRules, { controlId: editControlId });

    const onCancel = () => {
      this.setState({
        applyType: null,
        editControlId: null,
        dataBarColorModalVisible: false,
      });
    };

    return (
      <DataBarColor
        visible={dataBarColorModalVisible}
        colorRule={_.get(colorRule, applyType) || {}}
        onSave={(data: ApiPayload) => {
          const rules = colorRules.map((rule: { controlId?: ApiPayload }) => {
            if (rule.controlId === editControlId) {
              rule[applyType as keyof typeof rule] = data;
            }

            return rule;
          });
          onChangeDisplayValue('colorRules', rules);
          onCancel();
        }}
        onCancel={onCancel}
      />
    );
  }
  renderRuleColorModal() {
    const { ruleColorModalVisible, editControlId, applyType } = this.state;
    const { onChangeDisplayValue, currentReport } = this.props;
    const { yaxisList, displaySetup, reportType } = currentReport;
    const { colorRules = [] } = displaySetup;
    const colorRule = _.find(colorRules, { controlId: editControlId });

    const onCancel = () => {
      this.setState({
        applyType: null,
        editControlId: null,
        ruleColorModalVisible: false,
      });
    };

    return (
      <RuleColor
        visible={ruleColorModalVisible}
        reportType={reportType}
        yaxisList={yaxisList}
        currentControlId={_.get(colorRule, 'controlId')}
        colorRule={_.get(colorRule, applyType) || {}}
        onSave={(data: ApiPayload) => {
          const rules = colorRules.map((rule: { controlId?: ApiPayload }) => {
            if (rule.controlId === editControlId) {
              rule[applyType as keyof typeof rule] = data;
            }

            return rule;
          });
          onChangeDisplayValue('colorRules', rules);
          onCancel();
        }}
        onCancel={onCancel}
      />
    );
  }
  renderAddDropdown() {
    const { onChangeDisplayValue, currentReport } = this.props;
    const { yaxisList, displaySetup } = currentReport;
    const { colorRules = [] } = displaySetup;
    const selectIds = colorRules.map((data: ApiPayload) => data.controlId);
    const data = yaxisList.filter((data: ApiPayload) => !selectIds.includes(data.controlId)).filter((data: { normType: number; }) => data.normType !== 7);

    if (data.length) {
      return (
        <Dropdown
          placement="topLeft"
          trigger={['click']}
          popupRender={() => (
            <Menu className="chartMenu">
              {data.map((data: ApiPayload) => (
                <Menu.Item
                  key={data.controlId}
                  className="pTop7 pBottom7 pLeft20"
                  onClick={() => {
                    const rules = colorRules.concat({
                      controlId: data.controlId,
                    });
                    onChangeDisplayValue('colorRules', rules);
                  }}
                >
                  {data.controlName}
                </Menu.Item>
              ))}
            </Menu>
          )}
        >
          <AddLine className="Font13 valignWrapper pointer" onClick={(e: Pick<React.SyntheticEvent, "preventDefault">) => e.preventDefault()}>
            <Icon icon="add" />
            {_l('添加字段')}
          </AddLine>
        </Dropdown>
      );
    } else {
      return null;
    }
  }
  override render() {
    const { onChangeDisplayValue, currentReport } = this.props;
    const { yaxisList, displaySetup } = currentReport;
    const { colorRules = [] } = displaySetup;
    const selectIds = colorRules.map((data: ApiPayload) => data.controlId);
    const filterYaxisList = yaxisList.filter((data: { normType: number; }) => data.normType !== 7);
    return (
      <div className="mBottom16">
        {colorRules.map((data: ApiPayload) => (
          <ColorRuleItem key={data.controlId} className="flexRow valignWrapper mBottom10">
            <Icon
              icon="trash"
              className="textTertiary Font18 pointer mLeft5 deleteColorRule"
              onClick={() => {
                const rules = colorRules.filter((item: { controlId?: ApiPayload }) => item.controlId !== data.controlId);
                onChangeDisplayValue('colorRules', rules);
              }}
            />
            <Select
              className={cx('chartSelect flex mRight5', {
                Red: data.controlId && !_.find(filterYaxisList, { controlId: data.controlId }),
              })}
              style={{ minWidth: 0 }}
              value={
                data.controlId
                  ? _.find(filterYaxisList, { controlId: data.controlId })
                    ? data.controlId
                    : _l('已删除')
                  : undefined
              }
              suffixIcon={<Icon icon="expand_more" className="textTertiary Font20" />}
              onChange={value => {
                const rules = colorRules.map((item: { controlId?: ApiPayload }) => {
                  if (item.controlId === data.controlId) {
                    item.controlId = value;
                  }

                  return item;
                });
                onChangeDisplayValue('colorRules', rules);
              }}
            >
              {filterYaxisList.map((item: { controlId?: ApiPayload; controlName?: ApiPayload }) => (
                <Select.Option
                  key={item.controlId}
                  className="selectOptionWrapper"
                  value={item.controlId}
                  disabled={item.controlId !== data.controlId && selectIds.includes(item.controlId)}
                >
                  {item.controlName}
                </Select.Option>
              ))}
            </Select>
            <Tooltip title={_l('字体色')}>
              <EntranceWrapper
                className="ruleIcon flexRow valignWrapper pointer"
                onClick={() => {
                  this.setState({
                    ruleColorModalVisible: true,
                    editControlId: data.controlId,
                    applyType: 'textColorRule',
                  });
                }}
              >
                <Icon
                  className={cx('Font16', data.textColorRule ? 'colorPrimary' : 'textTertiary')}
                  icon="text_bold2"
                />
                {data.textColorRule && (
                  <Icon
                    icon="cancel"
                    className="textTertiary Font15 pointer close"
                    onClick={e => {
                      e.stopPropagation();
                      const rules = colorRules.map((item: { controlId?: ApiPayload; textColorRule?: ApiPayload }) => {
                        if (item.controlId === data.controlId) {
                          item.textColorRule = undefined;
                        }

                        return item;
                      });
                      onChangeDisplayValue('colorRules', rules);
                    }}
                  />
                )}
              </EntranceWrapper>
            </Tooltip>
            <Tooltip title={_l('背景色')}>
              <EntranceWrapper
                className="ruleIcon flexRow valignWrapper pointer"
                onClick={() => {
                  this.setState({
                    ruleColorModalVisible: true,
                    editControlId: data.controlId,
                    applyType: 'bgColorRule',
                  });
                }}
              >
                <Icon
                  className={cx('Font18', data.bgColorRule ? 'colorPrimary' : 'textTertiary')}
                  icon="background_color"
                />
                {data.bgColorRule && (
                  <Icon
                    icon="cancel"
                    className="textTertiary Font15 pointer close"
                    onClick={e => {
                      e.stopPropagation();
                      const rules = colorRules.map((item: { controlId?: ApiPayload; bgColorRule?: ApiPayload }) => {
                        if (item.controlId === data.controlId) {
                          item.bgColorRule = undefined;
                        }

                        return item;
                      });
                      onChangeDisplayValue('colorRules', rules);
                    }}
                  />
                )}
              </EntranceWrapper>
            </Tooltip>
            <Tooltip title={_l('数据条')}>
              <EntranceWrapper
                className="ruleIcon flexRow valignWrapper pointer"
                onClick={() => {
                  this.setState({
                    dataBarColorModalVisible: true,
                    editControlId: data.controlId,
                    applyType: 'dataBarRule',
                  });
                }}
              >
                <Icon className={cx('Font16', data.dataBarRule ? 'colorPrimary' : 'textTertiary')} icon="data_bar" />
                {data.dataBarRule && (
                  <Icon
                    icon="cancel"
                    className="textTertiary Font15 pointer close"
                    onClick={e => {
                      e.stopPropagation();
                      const rules = colorRules.map((item: { controlId?: ApiPayload; dataBarRule?: ApiPayload }) => {
                        if (item.controlId === data.controlId) {
                          item.dataBarRule = undefined;
                        }

                        return item;
                      });
                      onChangeDisplayValue('colorRules', rules);
                    }}
                  />
                )}
              </EntranceWrapper>
            </Tooltip>
          </ColorRuleItem>
        ))}
        {this.renderAddDropdown()}
        {this.renderRuleColorModal()}
        {this.renderDataBarModal()}
      </div>
    );
  }
}
