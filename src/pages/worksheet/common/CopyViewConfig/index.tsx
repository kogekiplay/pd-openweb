import { Fragment, useRef } from 'react';
import { useSetState } from 'react-use';
import { Select } from 'antd';
import cx from 'classnames';
import _ from 'lodash';
import PropTypes from 'prop-types';
import styled from 'styled-components';
import { Checkbox, Dialog, Icon, Input, Radio, SvgIcon } from 'ming-ui';
import functionWrap from 'ming-ui/components/FunctionWrap';
import worksheetAjax from 'src/api/worksheet';
import { VIEW_DISPLAY_TYPE, VIEW_TYPE_ICON } from 'worksheet/constants/enum';
import { getTranslateInfo } from 'src/utils/app';
import {
  COPY_CONFIGS,
  COPY_CONFIGS_BY_GROUP,
  DEFAULT_KEYS,
  TITLE_ENUM,
  VIEW_TYPE_FILTER_CONFIG,
  VIEW_TYPE_OPTIONS,
} from './config';

const ContentWrap = styled.div`
  display: flex;
  flex-direction: ${props => (props.isCopyFrom ? 'column' : 'column-reverse')};
  gap: var(--space-6);
  padding: 0 var(--space-6);
  margin-bottom: 14px;
  .SelectWrap {
    position: relative;
    .expandIcon {
      position: absolute;
      top: 10px;
      right: 13px;
    }
  }
  .selectViewCon {
    .ant-select-content {
      height: 36px !important;
      input {
        height: 34px !important;
      }
    }
    .ant-select-placeholder,
    &.ant-select-single .ant-select-content > div,
    .ant-select-single .ant-select-content > div,
    .ant-select-selection-item > div,
    .ant-select-content-value > div {
      line-height: 34px !important;
    }
    &.ant-select-multiple .ant-select-selection-item {
      border-radius: var(--radius-pill) !important;
      align-items: center !important;
      background: var(--color-background-secondary) !important;
      border: none !important;
      padding: 0 10px;
      .ant-select-selection-item-remove {
        margin-left: var(--space-2);
      }
    }
  }
  .selectTypeRadio {
    .Radio-box {
      margin-right: 10px !important;
    }
  }
`;

const SearchCon = styled.div`
  width: 100%;
  display: flex;
  align-items: center;
  padding: 0 var(--space-3);
  border-bottom: 1px solid var(--color-border-primary);
  margin-bottom: 6px;
  input {
    flex: 1;
    border: none !important;
  }
`;

const EmptyWrap = styled.div`
  display: flex;
  align-items: center;
  height: 80px;
  > div {
    text-align: center;
    width: 100%;
  }
`;

const SelectItem = styled.div`
  min-height: 26px;
  svg {
    vertical-align: middle !important;
  }
`;

const DialogWrap = styled(Dialog)`
  .mui-dialog-header {
    border-bottom: 1px solid var(--color-border-secondary) !important;
  }
  .mui-dialog-body {
    padding: var(--space-4) 0 22px !important;
  }
`;

const getFilters = (filterView: ApiPayload) => {
  const filterList = _.get(VIEW_TYPE_FILTER_CONFIG, VIEW_DISPLAY_TYPE[filterView.viewType as keyof typeof VIEW_DISPLAY_TYPE]);
  const { worksheetId, viewId } = filterView;

  if (worksheetId === viewId) {
    //管理视图
    return filterList.concat(['CardSet', 'Filter', 'Controls', 'Print', 'MobileSet', 'urlParams']);
  }

  switch (VIEW_DISPLAY_TYPE[filterView.viewType as keyof typeof VIEW_DISPLAY_TYPE]) {
    case 'detail':
      return filterView.childType === 1 ? filterList.concat(['FastFilter', 'CardSet']) : filterList;
    case 'structure':
      return filterView.childType === 2
        ? filterList.concat(['FastFilter', 'NavGroup'])
        : filterView.advancedSetting.hierarchyViewType === '3'
          ? filterList.filter((l: ApiPayload) => !['ColStyle', 'Show'].includes(l)).concat('CardSet')
          : filterList;
    default:
      return filterList;
  }
};
const isFilterCardSet = (view1: ApiPayload, view2: ApiPayload) => {
  return (
    ([3, 1, 6, 2].includes(view1.viewType) && [5, 4, 8].includes(view2.viewType)) ||
    ([3, 1, 6, 2].includes(view2.viewType) && [5, 4, 8].includes(view1.viewType))
  );
};
const renderSelectViews = (list: ApiPayload) => {
  return list.map((item: { viewType: ApiPayload; worksheetId: ApiPayload; viewId: ApiPayload; name: string }) => {
    const isCustomize = VIEW_DISPLAY_TYPE[item.viewType as keyof typeof VIEW_DISPLAY_TYPE] === 'customize';
    const isManageView = item.worksheetId === item.viewId;
    const viewInfo: { color?: string; icon?: string } = VIEW_TYPE_ICON.find(it => it.id === VIEW_DISPLAY_TYPE[item.viewType as keyof typeof VIEW_DISPLAY_TYPE]) || {};

    return (
      <Select.Option key={`select-view-item-${item.viewId}`} value={item.viewId}>
        <SelectItem className="valignWrapper">
          {isCustomize ? (
            <SvgIcon
              url={_.get(item, 'pluginInfo.iconUrl') || 'https://fp1.mingdaoyun.cn/customIcon/sys_12_4_puzzle.svg'}
              fill={_.get(item, 'pluginInfo.iconColor') || 'var(--color-cyan-dark)'}
              size={18}
            />
          ) : (
            <Icon style={{ color: viewInfo.color, fontSize: '18px' }} icon={viewInfo.icon} />
          )}
          <span className="overflow_ellipsis flex mLeft8">
            {item.name || (isManageView ? _l('数据管理') : _l('未命名'))}
          </span>
        </SelectItem>
      </Select.Option>
    );
  });
};

export default function CopyViewConfig(props: ApiPayload) {
  const { visible, type = 1, appId, view = {}, views = [], onClose = () => {}, updateViews } = props;
  const isCopyFrom = type === 1;
  const otherViews = views
    .map((view: { viewId: ApiPayload; name: string }) => {
      return {
        ...view,
        name: getTranslateInfo(appId, null, view.viewId).name || view.name,
      };
    })
    .filter((l: { viewId: ApiPayload }) => l.viewId !== view.viewId);
  const inputRef = useRef<any>(undefined);

  const getConfigs = (viewId?: string | undefined): typeof COPY_CONFIGS => {
    const currentViewConfigs = COPY_CONFIGS.filter(l => !getFilters(view).includes(l.key));
    const currentViewId = viewId || selectViewId[0];

    if (!isCopyFrom || _.isEmpty(currentViewId)) return currentViewConfigs;

    const selected = _.find(views, l => l.viewId === currentViewId);

    return currentViewConfigs.filter(
      l => !getFilters(selected).includes(l.key) && (l.key !== 'CardSet' || !isFilterCardSet(selected, view)),
    );
  };

  const getDefaultConfig = (viewId: string): string[] => {
    return getConfigs(viewId)
      .filter((l: { key: ApiPayload }) => DEFAULT_KEYS.includes(l.key))
      .map((l: { key: ApiPayload }) => l.key);
  };

  const [{ keywords, viewType, selectViewId, selectConfigs, saveLoading }, setState] = useSetState({
    keywords: undefined as string | undefined,
    viewType: isCopyFrom ? undefined : 0,
    selectViewId: [] as string[],
    selectConfigs: isCopyFrom ? [] : getDefaultConfig(view.viewId),
    saveLoading: false,
  });

  const getSelectedViews = () => {
    return {
      sameType: otherViews.filter((l: { viewType: ApiPayload }) => l.viewType === view.viewType),
      otherType: otherViews.filter((l: { viewType: ApiPayload }) => l.viewType !== view.viewType),
    };
  };

  const filterFun = (l: ApiPayload) => !keywords || _.toLower(l.name).includes(_.toLower(keywords));

  const onBatchConfigs = (type: string) => {
    if (isCopyFrom && _.isEmpty(selectViewId)) return;

    setState({ selectConfigs: type === 'clear' ? [] : getConfigs().map((l: { key: ApiPayload }) => l.key) });
  };

  const onChangeSelectViews = (value: ApiPayload) => {
    setState({ selectViewId: isCopyFrom ? [value] : value });

    if (isCopyFrom) {
      setState({
        selectConfigs: getDefaultConfig(value),
      });
    }
  };

  const onSave = async () => {
    const targetViewIds = isCopyFrom ? [view.viewId] : viewType === 0 ? otherViews.map((l: { viewId: ApiPayload }) => l.viewId) : selectViewId;
    const param = {
      worksheetId: view.worksheetId,
      targetViewIds,
      viewId: !isCopyFrom ? view.viewId : selectViewId[0],
      copyKeys: COPY_CONFIGS.filter(l => selectConfigs.includes(l.key)).map(o => o.datakey),
    };
    setState({ saveLoading: true });
    const res = await worksheetAjax.copyWorksheetViewConfig(param);
    alert(res ? _l('复制成功') : _l('复制失败'), res ? 1 : 2);

    if (res) {
      const viewsRes = await worksheetAjax.getWorksheetViews({
        worksheetId: view.worksheetId,
        appId,
      });
      updateViews(viewsRes);
      onClose();
    }

    setState({ saveLoading: false });
  };

  const renderSelectView = () => {
    const selected = getSelectedViews();
    const others = selected.otherType.filter(filterFun);

    return (
      <div className="selectViewWrap">
        <div className="Font13 textPrimary mBottom6 bold">{_l('选择视图')}</div>
        {!isCopyFrom && (
          <div className="mBottom12">
            {VIEW_TYPE_OPTIONS.map((l, i) => (
              <Radio
                key={`selectViewWrap-${l.value}`}
                className={cx('selectTypeRadio', { mRight36: i === 0 })}
                text={l.text}
                checked={viewType === l.value}
                onClick={() => setState({ viewType: l.value })}
              />
            ))}
          </div>
        )}
        {(viewType === 1 || isCopyFrom) && (
          <div className="SelectWrap">
            <Select
              autoFocus
              defaultOpen
              value={selectViewId}
              showSearch={false}
              ref={inputRef}
              popupMatchSelectWidth={false}
              className="w100 selectViewCon"
              placeholder={_l('请选择')}
              mode={(isCopyFrom ? '' : 'multiple') as 'multiple'}
              suffixIcon={<Icon icon="expand_more" className="Font18 textTertiary" />}
              styles={{ popup: { root: { width: 512 } } }}
              popupRender={menu => (
                <div style={{ width: 512 }}>
                  <SearchCon className="searchCon">
                    <Icon icon="search" className="Font16 textPrimary" />
                    <Input
                      className="textPrimary"
                      value={keywords}
                      placeholder={_l('搜索')}
                      onChange={value => setState({ keywords: value })}
                      onKeyDown={e => e.stopPropagation()}
                    />
                  </SearchCon>
                  {_.isEmpty(otherViews.filter(filterFun)) ? (
                    <EmptyWrap>
                      <div>{_l('暂无视图')}</div>
                    </EmptyWrap>
                  ) : (
                    menu
                  )}
                </div>
              )}
              onChange={onChangeSelectViews}
            >
              {renderSelectViews(selected.sameType.filter(filterFun))}
              {!_.isEmpty(others) && (
                <Select.Option disabled>
                  <div className="Font13 textSecondary">{_l('其他视图')}</div>
                </Select.Option>
              )}
              {renderSelectViews(others)}
            </Select>
            {!isCopyFrom && <Icon icon="expand_more" className="Font18 textTertiary expandIcon" />}
          </div>
        )}
      </div>
    );
  };

  const renderConfig = () => {
    const disabledBtn = isCopyFrom && _.isEmpty(selectViewId);
    const configs = getConfigs();

    return (
      <div className="configWrap">
        <div className="Font13 textPrimary mBottom16 bold">{_l('选择要复制的配置项')}</div>
        <div className="flexRow">
          <div className="flex">
            {COPY_CONFIGS_BY_GROUP.map((o, index) => {
              let list = configs.filter((it: { key: ApiPayload }) => o.types.includes(it.key));

              if (list.length > 0) {
                return (
                  <Fragment key={index}>
                    <div className="pBottom10 textSecondary">{o.title}</div>
                    {list.map((l: { icon: string; label: ApiPayload; key: ApiPayload }, index: number) => {
                      return (
                        <div key={index} className="valignWrapper mBottom12">
                          <Checkbox
                            text={
                              <div className="inlineFlexRow alignItemsCenter mTop2">
                                <Icon icon={l.icon} className="Font20 mLeft4 mRight8 textTertiary" />
                                <span className="textPrimary Font13">{l.label}</span>
                              </div>
                            }
                            disabled={disabledBtn}
                            checked={selectConfigs.includes(l.key)}
                            onClick={value =>
                              setState({
                                selectConfigs: value
                                  ? selectConfigs.filter((m: ApiPayload) => m !== l.key)
                                  : selectConfigs.concat(l.key),
                              })
                            }
                          />
                        </div>
                      );
                    })}
                  </Fragment>
                );
              }
              return undefined;
            })}
          </div>
          <div>
            <span
              className={cx(
                'mRight24',
                disabledBtn ? 'textTertiary cursorNotAllowed' : 'colorPrimary Hand hoverColorPrimaryDark',
              )}
              onClick={() => onBatchConfigs('all')}
            >
              {_l('选择全部')}
            </span>
            <span
              className={disabledBtn ? 'textTertiary cursorNotAllowed' : 'colorPrimary Hand hoverColorPrimaryDark'}
              onClick={() => onBatchConfigs('clear')}
            >
              {_l('清除全部')}
            </span>
          </div>
        </div>
      </div>
    );
  };

  return (
    <DialogWrap
      width={560}
      visible={visible}
      title={TITLE_ENUM[type]}
      okDisabled={(_.isEmpty(selectViewId) && viewType !== 0) || _.isEmpty(selectConfigs) || saveLoading}
      okText={saveLoading ? _l('保存中...') : _l('确定')}
      onOk={onSave}
      onCancel={onClose}
    >
      <ContentWrap isCopyFrom={isCopyFrom}>
        {renderSelectView()}
        {renderConfig()}
      </ContentWrap>
    </DialogWrap>
  );
}

CopyViewConfig.propTypes = {
  appId: PropTypes.string,
  visible: PropTypes.bool, // 弹层的显示隐藏
  type: PropTypes.number, // 类型 1: 复制另一个视图的配置 2: 将配置应用到其他视图
  view: PropTypes.object, // 当前的视图配置
  views: PropTypes.array, // 全部视图
  onClose: PropTypes.func,
  updateViews: PropTypes.func, // 更新所有视图
};

export const copyViewConfig = (props: ApiPayload) => functionWrap(CopyViewConfig, props);
