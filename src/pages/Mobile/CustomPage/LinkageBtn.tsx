import { Fragment } from 'react';
import { connect } from 'react-redux';
import { bindActionCreators } from 'redux';
import { Popover } from 'antd';
import _ from 'lodash';
import styled from 'styled-components';
import { Icon } from 'ming-ui';
import { chartNav } from 'statistics/common/chartNav';
import type { RootState } from 'src/redux/types';
import { htmlEncodeReg } from 'src/utils/common';
import * as actions from './redux/actions';

const Wrap = styled.div`
  position: fixed;
  right: calc(20px + env(safe-area-inset-right, 0px));
  bottom: calc(80px + env(safe-area-inset-bottom, 0px));
  width: 48px;
  height: 48px;
  border-radius: var(--radius-circle);
  background-color: var(--color-background-primary);
  border: 1px solid var(--color-border-secondary);
  box-shadow: var(--shadow-md);
`;

const AutoLinkagePopover = styled.div`
  width: 300px;
  padding: 5px 0;
  .touchIconBtn {
    width: 36px;
    height: 36px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }
  .linkageFilterWrap {
    max-height: 300px;
    overflow-y: auto;
  }
  .linkageFilter {
    padding: 5px var(--space-2);
    border-radius: var(--radius-sm);
    &:hover {
      background-color: var(--color-background-hover);
    }
  }
`;

const LinkageBtn = props => {
  const { linkageFiltersGroup = {}, deleteLinkageFiltersGroup, deleteAllLinkageFiltersGroup } = props;

  if (_.isEmpty(linkageFiltersGroup)) {
    return null;
  }

  const renderLinkageFiltersPopover = () => {
    const toArray = () => {
      let result = [];

      for (let key in linkageFiltersGroup) {
        const item = linkageFiltersGroup[key];
        result.push({
          key,
          ...item,
        });
      }

      return result;
    };

    const res = toArray();
    return (
      <AutoLinkagePopover>
        <div className="valignWrapper" style={{ padding: '0 var(--space-1) 0 9px' }}>
          <div className="Font17 bold textPrimary flex">{_l('联动筛选')}</div>
          <Icon
            className="Font24 textTertiary pointer touchIconBtn"
            icon="close"
            onClick={() => document.querySelector('.autoLinkageTrigger').click()}
          />
        </div>
        {res.length ? (
          <Fragment>
            <div className="linkageFilterWrap">
              {res.map(item => (
                <div className="linkageFilter mTop10" key={item.reportId}>
                  <div className="flexRow alignItemsCenter mBottom2">
                    <Icon
                      className="Font16 mRight5 colorPrimary"
                      icon={_.find(chartNav, { type: item.reportType }).icon}
                    />
                    <div className="flex ellipsis bold">{item.reportName}</div>
                    <Icon
                      className="Font17 textTertiary pointer touchIconBtn"
                      icon="trash"
                      onClick={() => deleteLinkageFiltersGroup(item.key)}
                    />
                  </div>
                  <div className="flexColumn mLeft20">
                    {item.filters.map(n => (
                      <div
                        key={n.controlId}
                        dangerouslySetInnerHTML={{
                          __html: _l(
                            '%0是%1',
                            `<span class="bold mRight2">${htmlEncodeReg(n.controlName)}</span>`,
                            `<span class="bold mLeft2">${htmlEncodeReg(n.controlValue || '--')}</span>`,
                          ),
                        }}
                      ></div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <div
              className="pointer colorPrimary mTop10 TxtRight"
              onClick={() => {
                deleteAllLinkageFiltersGroup();
                document.querySelector('.autoLinkageTrigger').click();
              }}
            >
              {_l('清空并关闭')}
            </div>
          </Fragment>
        ) : (
          <div className="flexColumn alignItemsCenter justifyContentCenter mTop20 mBottom20">
            <Icon className="Font64 textPlaceholder" icon="linkage_filter" />
            <div className="textTertiary mTop5 Font14">{_l('未发起联动筛选')}</div>
          </div>
        )}
      </AutoLinkagePopover>
    );
  };

  return (
    <Popover
      open={undefined}
      trigger="click"
      placement="topRight"
      arrow={{ pointAtCenter: true }}
      content={renderLinkageFiltersPopover()}
    >
      <Wrap className="flexRow alignItemsCenter justifyContentCenter card autoLinkageTrigger">
        <Icon icon="linkage_filter" className="Font22 colorPrimary" />
      </Wrap>
    </Popover>
  );
};

export default connect(
  (state: RootState) => ({
    linkageFiltersGroup: state.mobile.linkageFiltersGroup,
  }),
  dispatch =>
    bindActionCreators(_.pick(actions, ['deleteLinkageFiltersGroup', 'deleteAllLinkageFiltersGroup']), dispatch),
)(LinkageBtn);
