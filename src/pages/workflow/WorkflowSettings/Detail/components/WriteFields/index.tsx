import { Component, Fragment } from 'react';
import cx from 'classnames';
import _ from 'lodash';
import styled from 'styled-components';
import { Checkbox, Dialog, Icon, Switch } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import { NODE_TYPE } from '../../../enum';

const READ_TYPE = [20, 22, 25, 30, 31, 32, 33, 34, 37, 38, 45, 47, 51, 52, 53, 54, 10010];

const Box = styled.ul`
  > li {
    align-items: center;
    height: 40px;
    border-bottom: 1px solid var(--color-border-secondary);
    > div.flex {
      min-width: 0;
    }
    > div:not(.flex) {
      width: 84px;
    }
  }
`;

const SearchBox = styled.div`
  position: relative;
  input {
    box-sizing: border-box;
    height: 36px;
    padding: 0px 28px;
    border-radius: var(--radius-sm);
    border: 1px solid var(--color-border-primary);
    width: 300px;
  }
  .icon {
    position: absolute;
    top: 11px;
    left: 8px;
  }
`;

const DecryptBox = styled.span`
  color: var(--color-warning-text);
  padding: 3px 5px;
  background: var(--color-warning-bg);
  border: 1px solid var(--color-warning-border);
  border-radius: var(--radius-sm);
  font-size: var(--font-xs);
  min-width: max-content;
`;

interface WritableField {
  id?: string | undefined;
  workflow?: boolean | undefined;
  subFormProperties?: ApiPayload[] | undefined;
  showControls?: string[] | undefined;
  property?: number | string | undefined;
  isdecrypt?: number | string | undefined;
  sectionId?: string | undefined;
  showCard?: number | undefined;
  [setting: string]: ApiPayload;
}

export default class WriteFields extends Component<any, any> {
  static defaultProps = {
    data: [],
    hideTypes: [],
    readonlyControlTypes: [],
    updateSource: () => {},
    showCard: false,
    addNotAllowView: false,
    allowExport: false,
  };

  override state = {
    showTableControls: false,
    selectItem: {} as WritableField,
    foldIds: [] as string[],
    keywords: '',
  };

  /**
   * 是否禁用
   */
  isDisabled(item: ApiPayload, type?: string) {
    const { readonlyControlTypes, selectNodeType } = this.props;

    if (
      _.includes(READ_TYPE.concat(readonlyControlTypes), item.type) ||
      item.type > 10000 ||
      (item.type === 29 &&
        _.includes(['2', '5', '6'], item.showType) &&
        (type === 'REQUIRED' || selectNodeType === NODE_TYPE.LINK)) ||
      (_.includes([43, 49], item.type) && type === 'REQUIRED')
    ) {
      return true;
    }

    return false;
  }

  /**
   * 全选操作
   */
  updateAllSettings({ key, checked }: { key: 'LOOK' | 'EDIT' | 'REQUIRED' | 'DECRYPT'; checked: string | boolean }) {
    const { data, updateSource } = this.props;
    const { showTableControls, selectItem } = this.state;
    const formProperties = _.cloneDeep(showTableControls ? selectItem.subFormProperties! : data);

    if (key === 'LOOK') {
      formProperties.forEach((item: { property: number; showCard: number }) => {
        if (!checked) {
          item.property = 4;
          item.showCard = 0;
        } else if (item.property === 4) {
          item.property = 1;
        }
      });
    }

    if (key === 'EDIT') {
      formProperties.forEach((item: { property: number; isdecrypt: string }) => {
        if (!this.isDisabled(item)) {
          if (!checked) {
            item.property = 1;
          } else if (_.includes([1, 4], item.property)) {
            item.property = 2;
            item.isdecrypt = '1';
          }
        }
      });
    }

    if (key === 'REQUIRED') {
      formProperties.forEach((item: { property: number; isdecrypt: string }) => {
        if (!this.isDisabled(item, 'REQUIRED')) {
          if (!checked) {
            item.property = 2;
          } else if (_.includes([1, 2, 4], item.property)) {
            item.property = 3;
          }

          item.isdecrypt = '1';
        }
      });
    }

    if (key === 'DECRYPT') {
      formProperties.forEach((item: { datamask: string; property: ApiPayload; isdecrypt: ApiPayload; showCard: number }) => {
        if (item.datamask === '1' && _.includes([1, 4], item.property)) {
          item.isdecrypt = checked;

          if (checked === '0') {
            item.showCard = 0;
          }
        }
      });
    }

    if (showTableControls) {
      this.setState({ selectItem: Object.assign({}, selectItem, { subFormProperties: formProperties }) });
    } else {
      updateSource({ formProperties });
    }
  }

  onChange(item: ApiPayload, value: number | string, key: 'property' | 'isdecrypt' = 'property') {
    const { data, updateSource } = this.props;
    const { showTableControls, selectItem } = this.state;
    const formProperties = _.cloneDeep(showTableControls ? selectItem.subFormProperties! : data);

    formProperties.forEach((o: WritableField) => {
      if (o.id === item.id) {
        o[key] = value;

        if (key === 'property' && _.includes([2, 3], value)) {
          o.isdecrypt = '1';
        }

        // 不勾选解码 不能作为摘要字段
        if (key === 'isdecrypt' && value === '0') {
          o.showCard = 0;
        }

        // 标签页下的字段
        if (item.sectionId) {
          formProperties.forEach((o: WritableField) => {
            if (item.sectionId === o.id) {
              // 字段可见 标签页可见
              if (value !== 4) {
                o[key] = 1;
              }

              // 字段不可见 标签页下的所有字段不可见 标签页不可见
              if (
                value === 4 &&
                !formProperties.filter((o: { sectionId: ApiPayload; property: number }) => o.sectionId === item.sectionId && o.property !== 4).length
              ) {
                o[key] = 4;
              }
            }
          });
        }
      }
    });

    // 分段
    if (item.type === 52) {
      formProperties.forEach((o: WritableField) => {
        if (o.sectionId === item.id && (!this.isDisabled(o) || _.includes([1, 4], value))) {
          o[key] = value;
        }
      });
    }

    if (key === 'property' && value === 4) {
      formProperties.forEach((o: { property: number; showCard: number }) => {
        if (o.property === 4) {
          o.showCard = 0;
        }
      });
    }

    if (showTableControls) {
      this.setState({ selectItem: Object.assign({}, selectItem, { subFormProperties: formProperties }) });
    } else {
      updateSource({ formProperties });
    }
  }

  onChangeCard(id: string, showCard: number) {
    const { data, updateSource } = this.props;
    const formProperties = _.cloneDeep(data);

    if (formProperties.filter((item: { showCard: ApiPayload }) => !!item.showCard).length >= 8 && !!showCard) {
      alert(_l('最多可设置8个字段'), 2);
      return;
    }

    formProperties.forEach((item: { id: string; showCard: ApiPayload; datamask: string; isdecrypt: string }) => {
      if (item.id === id) {
        item.showCard = showCard;

        // 显示摘要 必须解码
        if (showCard && item.datamask === '1') {
          item.isdecrypt = '1';
        }
      }
    });

    updateSource({ formProperties });
  }

  renderContent({ data, showCard = false, isChildTable = false }: { data: ApiPayload; showCard?: ApiPayload; isChildTable?: ApiPayload }) {
    const { hideTypes } = this.props;

    return (
      <Box className="mTop15">
        <li className="flexRow">
          <div className="flex bold">{_l('名称')}</div>
          <div className="mLeft16">
            {!_.includes(hideTypes, 1) && (
              <Checkbox
                className="InlineBlock Font12 TxtMiddle"
                text={_l('查看')}
                clearselected={
                  data.filter((item: { property: number }) => item.property === 4).length !== data.length &&
                  data.filter((item: { property: number }) => item.property === 4).length
                }
                checked={!data.filter((item: { property: number }) => item.property === 4).length}
                onClick={(checked: boolean) => this.updateAllSettings({ key: 'LOOK', checked: !checked })}
              />
            )}
          </div>
          <div className="mLeft16">
            {!_.includes(hideTypes, 2) && (
              <Checkbox
                className="InlineBlock Font12 TxtMiddle"
                text={_l('编辑')}
                clearselected={
                  data.filter((item: { property: number }) => item.property === 2 || item.property === 3).length &&
                  !(
                    data.filter((item: { property: number }) => item.property === 2 || item.property === 3).length ===
                    data.filter((item: ApiPayload) => !this.isDisabled(item)).length
                  )
                }
                checked={
                  data.filter((item: { property: number }) => item.property === 2 || item.property === 3).length ===
                  data.filter((item: ApiPayload) => !this.isDisabled(item)).length
                }
                onClick={(checked: boolean) => this.updateAllSettings({ key: 'EDIT', checked: !checked })}
              />
            )}
          </div>
          <div className="mLeft16">
            {!_.includes(hideTypes, 3) && (
              <Checkbox
                className="InlineBlock Font12 TxtMiddle"
                text={_l('必填')}
                clearselected={
                  data.filter((item: { property: number }) => item.property === 3).length &&
                  !(
                    data.filter((item: { property: number }) => item.property === 3).length ===
                    data.filter((item: ApiPayload) => !this.isDisabled(item, 'REQUIRED')).length
                  )
                }
                checked={
                  data.filter((item: { property: number }) => item.property === 3).length ===
                  data.filter((item: ApiPayload) => !this.isDisabled(item, 'REQUIRED')).length
                }
                onClick={(checked: boolean) => this.updateAllSettings({ key: 'REQUIRED', checked: !checked })}
              />
            )}
          </div>
          <div className="mLeft16">
            {!_.includes(hideTypes, 1) && (
              <Checkbox
                className="InlineBlock Font12 TxtMiddle"
                text={_l('解码')}
                clearselected={
                  data.filter((item: { datamask: string; isdecrypt: string }) => item.datamask === '1' && item.isdecrypt === '1').length &&
                  data.filter((item: { datamask: string; isdecrypt: string }) => item.datamask === '1' && item.isdecrypt === '1').length !==
                    data.filter((item: { datamask: string }) => item.datamask === '1').length
                }
                checked={data.filter((item: { datamask: string; isdecrypt: string }) => item.datamask === '1' && item.isdecrypt === '1').length}
                onClick={(checked: boolean) =>
                  this.updateAllSettings({
                    key: 'DECRYPT',
                    checked:
                      (checked &&
                        data.filter((item: { datamask: string; isdecrypt: string }) => item.datamask === '1' && item.isdecrypt === '1').length !==
                          data.filter((item: { datamask: string }) => item.datamask === '1').length) ||
                      !checked
                        ? '1'
                        : '0',
                  })
                }
              />
            )}
          </div>
          {showCard && (
            <div className="mLeft16 mRight16 cursorDefault" style={{ width: 60 }}>
              <Tooltip
                title={_l('指定摘要字段，使其在流程列表中直接显示，帮助您快速掌握待处理事项的内容。')}
                placement="bottomLeft"
              >
                <span>{_l('摘要')}</span>
              </Tooltip>
            </div>
          )}
        </li>
        {this.renderField(data, showCard, isChildTable)}
      </Box>
    );
  }

  /**
   * 渲染字段
   */
  renderField(data: ApiPayload, showCard: boolean, isChildTable: boolean, isSubData?: boolean | undefined) {
    const { hideTypes, selectNodeType } = this.props;
    const { foldIds, keywords } = this.state;

    return data
      .filter(
        (item: { name: string }) => (item.name || '').toLocaleLowerCase().indexOf(keywords.trim().toLocaleLowerCase()) > -1 || isChildTable,
      )
      .filter((item: { sectionId: ApiPayload }) => !item.sectionId || isChildTable || !!isSubData)
      .map((item: { type: number; id: string; name: string; datamask: string; subFormProperties: ApiPayload; property: ApiPayload; detailTable: ApiPayload; isdecrypt: string; showCard: ApiPayload }, i: number) => {
        return (
          <Fragment key={i}>
            <li className={cx('flexRow', { mLeft30: isSubData })}>
              <div
                className={cx('flex flexRow alignItemsCenter', { 'hoverColorPrimary pointer': item.type === 52 })}
                onClick={() => {
                  if (item.type === 52) {
                    this.setState({
                      foldIds: _.includes(foldIds, item.id)
                        ? foldIds.filter(o => o !== item.id)
                        : foldIds.concat(item.id),
                    });
                  }
                }}
              >
                {item.type === 52 && (
                  <i
                    className={cx(
                      'mRight5 textSecondary',
                      _.includes(foldIds, item.id) ? 'icon-arrow-right-tip' : 'icon-arrow-down',
                    )}
                  />
                )}
                <div className="ellipsis" title={item.name || (item.type === 22 ? _l('分段') : _l('备注'))}>
                  {item.name || (item.type === 22 ? _l('分段') : _l('备注'))}
                </div>
                {item.datamask === '1' && !_.includes(hideTypes, 1) && (
                  <DecryptBox className="mLeft5">{_l('脱敏')}</DecryptBox>
                )}
                {item.type === 29 && !!(item.subFormProperties || []).length && selectNodeType !== NODE_TYPE.CC && (
                  <Tooltip title={_l('设置子表操作和列权限')} placement="bottomRight">
                    <div
                      className="mLeft5 textSecondary hoverColorPrimary pointer pointerEventsAuto"
                      style={{ display: 'inline-flex' }}
                      onClick={() =>
                        this.setState({
                          showTableControls: true,
                          selectItem: item,
                        })
                      }
                    >
                      <Icon type="settings" className="Font16" />
                    </div>
                  </Tooltip>
                )}
              </div>
              <div className="mLeft16">
                {!_.includes(hideTypes, 1) && (
                  <Checkbox
                    clearselected={
                      item.property !== 4 &&
                      item.type === 52 &&
                      data.filter((o: WritableField) => o.sectionId === item.id).length !==
                        data.filter((o: { sectionId: ApiPayload; property: number }) => o.sectionId === item.id && o.property !== 4).length
                    }
                    checked={item.property !== 4}
                    onClick={(checked: boolean) =>
                      this.onChange(
                        item,
                        checked &&
                          item.type === 52 &&
                          data.filter((o: WritableField) => o.sectionId === item.id).length !==
                            data.filter((o: { sectionId: ApiPayload; property: number }) => o.sectionId === item.id && o.property !== 4).length
                          ? 1
                          : checked
                            ? 4
                            : 1,
                      )
                    }
                  />
                )}
              </div>
              <div className="mLeft16">
                {!this.isDisabled(item) && (!isChildTable || !item.detailTable) && !_.includes(hideTypes, 2) && (
                  <Checkbox
                    checked={item.property === 2 || item.property === 3}
                    onClick={(checked: boolean) => this.onChange(item, checked ? 1 : 2)}
                  />
                )}
              </div>
              <div className="mLeft16">
                {!this.isDisabled(item, 'REQUIRED') &&
                  (!isChildTable || !item.detailTable) &&
                  !_.includes(hideTypes, 3) && (
                    <Checkbox
                      checked={item.property === 3}
                      onClick={(checked: boolean) => this.onChange(item, checked ? 2 : 3)}
                    />
                  )}
              </div>
              <div className="mLeft16">
                {item.datamask === '1' && !_.includes(hideTypes, 1) && (
                  <Checkbox
                    checked={item.isdecrypt === '1'}
                    disabled={_.includes([2, 3], item.property)}
                    onClick={(checked: boolean) => this.onChange(item, checked ? '0' : '1', 'isdecrypt')}
                  />
                )}
              </div>
              {showCard && (
                <div className="mLeft16 mRight16" style={{ width: 60 }}>
                  {!_.includes([14, 21, 22, 40, 41, 42, 43, 45, 47, 49, 51, 52, 54, 10010], item.type) && (
                    <Checkbox
                      checked={item.showCard}
                      onClick={(checked: boolean) => this.onChangeCard(item.id, checked ? 0 : 1)}
                    />
                  )}
                </div>
              )}
            </li>
            {item.type === 52 &&
              !_.includes(foldIds, item.id) &&
              !!data.filter((o: WritableField) => o.sectionId === item.id).length &&
              this.renderField(
                data.filter((o: WritableField) => o.sectionId === item.id),
                showCard,
                isChildTable,
                true,
              )}
          </Fragment>
        );
      });
  }

  override render() {
    const { data, addNotAllowView, showCard, updateSource, hideTypes, allowExport } = this.props;
    const { showTableControls, selectItem } = this.state;

    return (
      <Fragment>
        <div className="flexRow alignItemsCenter">
          <SearchBox>
            <input
              name="writeFields"
              autoComplete="off"
              type="text"
              placeholder={_l('搜索')}
              onChange={e => this.setState({ keywords: e.target.value })}
            />
            <Icon type="search" className="textSecondary Font16" />
          </SearchBox>
          <div className="flex" />
          {!_.includes(hideTypes, 1) && (
            <Tooltip title={_l('勾选时，当工作表中新增字段时，新字段将自动设为允许查看')}>
              <div>
                <Checkbox
                  className="InlineBlock Font12 TxtMiddle"
                  text={_l('新增字段默认可查看')}
                  checked={!addNotAllowView}
                  onClick={(checked: boolean) => updateSource({ addNotAllowView: checked })}
                />
              </div>
            </Tooltip>
          )}
        </div>

        {this.renderContent({ data, showCard })}

        {showTableControls && (
          <Dialog
            visible
            width={680}
            title={_l('子表操作和列权限')}
            onCancel={() => this.setState({ showTableControls: false })}
            onOk={() => {
              updateSource({
                formProperties: data.map((item: { id: string }) => {
                  if (item.id === selectItem.id) {
                    item = Object.assign({}, item, selectItem);
                  }

                  return item;
                }),
              });

              this.setState({ showTableControls: false });
            }}
          >
            <div className="flexRow alignItemsCenter">
              <div className="flex bold Font14">{_l('操作')}</div>
              <Switch
                size="small"
                checked={selectItem.workflow}
                onClick={() =>
                  this.setState({ selectItem: Object.assign({}, selectItem, { workflow: !selectItem.workflow }) })
                }
              />
            </div>
            <div className="Font13 textSecondary mTop5">
              {_l('未开启时按照子表本身权限，开启后可配置子表的细分操作和列权限')}
            </div>

            {selectItem.workflow && (
              <Fragment>
                {!_.includes(hideTypes, 2) && (
                  <Fragment>
                    <div className="flexRow">
                      {[
                        { text: _l('可新增明细'), key: 'allowAdd' },
                        { text: _l('可编辑已有明细'), key: 'allowEdit' },
                        { text: _l('可删除已有明细'), key: 'allowCancel' },
                      ]
                        .concat(allowExport ? { text: _l('允许导出'), key: 'allowExport' } : [])
                        .map(item => (
                          <Checkbox
                            key={item.key}
                            className="mTop10 flex"
                            text={item.text}
                            checked={selectItem[item.key] === '1'}
                            onClick={(checked: boolean) =>
                              this.setState({
                                selectItem: Object.assign({}, selectItem, { [item.key]: !checked ? '1' : '0' }),
                              })
                            }
                          />
                        ))}
                    </div>
                  </Fragment>
                )}

                <div className="bold Font14 mTop25" style={{ marginBottom: -5 }}>
                  {_l('列权限')}
                </div>
                {this.renderContent({
                  data: selectItem.subFormProperties!.filter((o: { id?: string | undefined }) => _.includes(selectItem.showControls, o.id)),
                  isChildTable: true,
                })}
              </Fragment>
            )}
          </Dialog>
        )}
      </Fragment>
    );
  }
}
