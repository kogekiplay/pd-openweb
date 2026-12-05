import { Component } from 'react';
import cx from 'classnames';
import styled from 'styled-components';
import { Dialog } from 'ming-ui';
import FunctionWrap from 'ming-ui/components/FunctionWrap';
import EncryptBaseInfo from './EncryptBaseInfo';
import EncryptFieldList from './EncryptFieldList';

const DetailDialog = styled(Dialog)`
  height: unset !important;
  .mui-dialog-header {
    padding: 22px var(--space-5) var(--space-5) !important;
    .mui-dialog-default-title {
      font-weight: 600;
    }
  }
  .mui-dialog-body {
    padding: 0 !important;
    overflow: hidden !important;
  }
`;

const TabWrap = styled.div`
  display: flex;
  padding: 0 var(--space-5);
  border-bottom: 1px solid var(--color-border-primary);
  .tabItem {
    height: 100%;
    font-size: var(--font-sm);
    color: var(--color-text-title);
    margin-right: 26px;
    padding-bottom: var(--space-3);
  }
  .active {
    color: var(--color-primary-text);
    font-weight: 600;
    border-bottom: 2px solid var(--color-primary);
  }
`;

const TabList = [
  { tab: 1, title: _l('基本信息') },
  { tab: 2, title: _l('已加密字段') },
];

export interface EncryptDetailState {
  currentTab: number;
}

interface EncryptDetailProps {
  onCancel?: (() => void) | undefined;
  projectId?: string | undefined;
  encryptRuleId?: string | undefined;
  ruleDetail?: Record<string, unknown> | undefined;
  updateCurrentRow?: ((data: Record<string, unknown>) => void) | undefined;
}

class EncryptDetail extends Component<EncryptDetailProps, EncryptDetailState> {
  constructor(props: EncryptDetailProps) {
    super(props);
    this.state = {
      currentTab: 1,
    };
  }
  override render() {
    const { onCancel, projectId, encryptRuleId, ruleDetail } = this.props;
    const { currentTab } = this.state;
    const windowHeight = window.innerHeight || document.body.clientHeight || document.documentElement.clientHeight;

    return (
      <DetailDialog
        width={780}
        title={_l('加密规则详情')}
        visible
        onCancel={onCancel}
        showFooter={false}
        showCancel={false}
        maxHeight={windowHeight - 70}
      >
        <div className="flexColumn" style={{ height: `${windowHeight - 200}px` }}>
          <TabWrap>
            {TabList.map(item => (
              <div
                key={item.tab}
                className={cx('tabItem Hand', { active: currentTab === item.tab })}
                onClick={() => this.setState({ currentTab: item.tab })}
              >
                {item.title}
              </div>
            ))}
          </TabWrap>
          {currentTab === 1 && (
            <EncryptBaseInfo
              projectId={projectId}
              encryptRuleId={encryptRuleId}
              ruleDetail={ruleDetail}
              updateCurrentRow={this.props.updateCurrentRow}
            />
          )}
          {currentTab === 2 && <EncryptFieldList projectId={projectId} encryptRuleId={encryptRuleId} />}
        </div>
      </DetailDialog>
    );
  }
}

export const encryptDetailCon = (props: EncryptDetailProps) => FunctionWrap(EncryptDetail, { ...props });
