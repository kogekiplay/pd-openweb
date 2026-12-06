import { Component } from 'react';
import { connect } from 'react-redux';
import { bindActionCreators } from 'redux';
import { Select } from 'antd';
import { ActionSheet } from 'antd-mobile';
import cx from 'classnames';
import _ from 'lodash';
import styled from 'styled-components';
import { Icon } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import * as actions from 'worksheet/redux/actions/gunterview';
import { saveGunterExportFilters } from 'worksheet/views/GunterView/components/GunterExport/filterSnapshot';
import { PERIODS } from 'worksheet/views/GunterView/config';
import { withGunterScroll } from 'worksheet/views/GunterView/scrollContext';
import { getSearchData } from 'worksheet/views/util';
import SearchRecord from 'src/pages/worksheet/views/components/SearchRecord';
import type { RootState } from 'src/redux/types';
import { browserIsMobile, pathCompletion } from 'src/utils/common';
import Zoom from './Zoom';
import './index.less';

const ToolBarWrap = styled.div(
  ({ isMobile }) => `
  position: absolute;
  bottom: 20px;
  left: ${isMobile ? '16px' : 'auto'};
  right:  ${isMobile ? 'auto' : '20px'};
  background-color: var(--color-background-card);
  border-radius: var(--radius-pill);
  height: ${isMobile ? '40px' : '44px'};
  padding:${isMobile ? '0 18px' : '0 22px 0 16px'};
  z-index: 10;
  box-shadow: var(--shadow-lg);
  &.ant-select,
  & .ant-select {
    --ant-select-border-size: 0 !important;
  }
  .icon-download:hover {
    color: var(--color-primary) !important;
  }
  .line{
    height: 20px;
    margin: 10px 0 10px 10px;
    border: 1px solid var(--color-border-secondary);
  }
`,
);
const SelectWrap = styled(Select)`
  width: 85px;
  .ant-select-content {
    padding-left: 0 !important;
  }
  .ant-select-selection-item,
  .ant-select-content-value {
    text-align: center;
    padding-right: 11px !important;
  }
  &.ant-select-single.ant-select-open .ant-select-selection-item,
  &.ant-select-single.ant-select-open .ant-select-content-value {
    color: inherit;
  }
  .ant-select-input {
    display: none;
  }
  &:hover {
    .icon-arrow-down {
      color: var(--color-primary) !important;
    }
  }
  &.mobile {
    width: 60px;
    .ant-select-content {
      padding-left: 0 !important;
    }
  }
`;
let ToolBar = class ToolBar extends Component<any, any> {
  constructor(props) {
    super(props);
  }

  override componentWillUnmount() {
    this.actionSheetHandler && this.actionSheetHandler.close();
  }

  exportImage = () => {
    const { base, filters, quickFilter, loading } = this.props;

    if (loading) return;

    try {
      const exportId = saveGunterExportFilters({ base, filters, quickFilter });

      window.open(
        pathCompletion(`/app/${base.appId}/${base.worksheetId}/${base.viewId}/gunterExport?exportId=${exportId}`),
        '_blank',
        'noopener,noreferrer',
      );
    } catch {
      alert(_l('无法保存导出条件，请重试'), 2);
    }
  };

  renderPeriodSelect() {
    const { periodType, changeViewType, isMobile } = this.props;
    return (
      <SelectWrap
        className={cx({
          mobile: isMobile,
        })}
        suffixIcon={<Icon className="Font12 textTertiary" icon="arrow-down" />}
        defaultActiveFirstOption={false}
        defaultOpen={false}
        /* antd 6 两条弃用：
           dropdownClassName -> classNames.popup.root，bordered={false} -> variant="borderless"
           （报错原文就是 "Please use `classNames.popup.root` instead" / "Please use `variant` instead"） */
        classNames={{ popup: { root: 'gunterToolBarSelectWrapper' } }}
        value={periodType}
        variant="borderless"
        virtual={false}
        onChange={value => changeViewType(value, this.props.scrollController)}
      >
        {PERIODS.map(item => (
          <Select.Option key={item.value} value={item.value} className="gunterToolBarSelectOptionWrapper">
            {item.name}
          </Select.Option>
        ))}
      </SelectWrap>
    );
  }

  changeMobileViewType = () => {
    const { changeViewType } = this.props;
    this.actionSheetHandler = ActionSheet.show({
      actions: PERIODS.map(item => ({
        key: item.value,
        text: item.name,
      })),
      extra: (
        <div className="flexRow header">
          <span className="Font13 ">{_l('颗粒度')}</span>
          <div className="closeIcon" onClick={() => this.actionSheetHandler.close()}>
            <Icon icon="close" />
          </div>
        </div>
      ),
      onAction: (_action, index) => {
        const value = (_.find(PERIODS, (_v, i) => i === index) || []).value;
        changeViewType(value, this.props.scrollController);
        this.actionSheetHandler.close();
      },
    });
  };

  override render() {
    const { searchData, isMobile, mobileViewType, periodType } = this.props;
    const isMobileSingleView = mobileViewType == 'single';
    return (
      <ToolBarWrap isMobile={isMobile} className="flexRow valignWrapper toolBarWrap">
        {isMobile ? (
          <div onClick={this.changeMobileViewType}>
            {(_.find(PERIODS, v => v.value === periodType) || {}).name || _l('展开')}
            <Icon className="Font12 textTertiary mLeft6" icon="arrow-down" />
          </div>
        ) : (
          this.renderPeriodSelect()
        )}
        {isMobile && <div className="line"></div>}
        <Zoom />
        {isMobile && <div className="line"></div>}
        {isMobile && (
          <SearchRecord
            overlayClassName={isMobileSingleView ? 'singleViewSearchRecordDropdown' : 'mobileSearchRecordDropdown'}
            queryKey={searchData.queryKey}
            data={searchData.data}
            onSearch={record => {
              this.props.updateGunterSearchRecord(record);
            }}
            onClose={() => {
              this.props.updateGunterSearchRecord(null);
            }}
          >
            <Icon className="textSecondary Font18 pLeft2 mLeft16" icon="search" />
          </SearchRecord>
        )}
        {!isMobile && (
          <Tooltip title={this.props['loading'] ? _l('正在加载，请稍后导出') : _l('导出为图片')}>
            <Icon
              icon="download"
              className="textSecondary Font18 mRight14 pointer mLeft24"
              aria-disabled={this.props['loading']}
              onClick={this.exportImage}
            />
          </Tooltip>
        )}
      </ToolBarWrap>
    );
  }
};
ToolBar = connect(
  (state: RootState) => ({
    ..._.pick(state.sheet, ['base', 'filters', 'quickFilter']),
    ..._.pick(state.sheet.gunterView, ['periodType', 'loading']),
    searchData: browserIsMobile() ? getSearchData(state.sheet) : {},
    mobileViewType: _.get(state.mobile, ['base', 'type']),
  }),
  dispatch => bindActionCreators(actions, dispatch),
)(withGunterScroll(ToolBar));
export default ToolBar;
