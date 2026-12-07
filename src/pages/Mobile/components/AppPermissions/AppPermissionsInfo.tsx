import React from 'react';
import { Button, Dialog, Popup } from 'antd-mobile';
import styled from 'styled-components';
import { Textarea } from 'ming-ui';
import appManagementApi from 'src/api/appManagement';
import RestrictAccessStatus from 'src/components/restrictAccessStatus';
import Back from '../Back';
import noRoleImg from './img/lock.png';
import noAppImg from './img/noApp.png';
import noAppListImg from './img/noList.png';

const ApplyJoinAppPopup = styled(Popup)`
  .adm-popup-body {
    border-radius: var(--radius-md) var(--radius-md) 0 0;
    padding: var(--space-4) max(15px, env(safe-area-inset-right, 0px)) calc(7px + env(safe-area-inset-bottom, 0px))
      max(15px, env(safe-area-inset-left, 0px));
    background: var(--color-background-card);
    .ming.Textarea {
      border: 1px solid var(--color-border-secondary);
      &::placeholder {
        color: var(--color-text-disabled);
      }
    }
  }
`;

const STATUS_TO_TEXT: Record<number, { src: string; text: string }> = {
  1: { src: noAppListImg, text: _l('请前往Web端创建工作表，开始构建你的应用') },
  2: { src: noAppImg, text: _l('应用不存在') },
  3: { src: noAppImg, text: _l('应用已删除') },
  4: { src: noRoleImg, text: _l('你还不是应用成员，无权访问此应用') },
  5: { src: noRoleImg, text: _l('未分配任何工作表，请联系此应用的管理员') },
  6: { src: noAppImg, text: _l('工作表或自定义页面已删除') },
  20: { src: noRoleImg, text: _l('当前应用已过期') },
  30: { src: noAppImg, text: _l('应用已删除，如需使用请从回收站内恢复') },
  31: { src: noAppImg, text: _l('应用已被彻底删除，如需使用请重新安装') },
};

interface AppPermissionsInfoState {
  isAppActioning: boolean;
  applyJoinAppVisible?: boolean | undefined;
  remark?: string | undefined;
}

export interface AppPermissionsInfoProps {
  appId: string;
  appStatus: number;
}

export default class AppPermissionsInfo extends React.Component<AppPermissionsInfoProps, AppPermissionsInfoState> {
  constructor(props: AppPermissionsInfoProps) {
    super(props);
    this.state = {
      isAppActioning: false,
    };
  }
  handleAddAppApply = () => {
    const { appId } = this.props;
    const { remark } = this.state;

    this.setState({ isAppActioning: true, applyJoinAppVisible: false, remark: '' });

    appManagementApi
      .addAppApply({
        appId,
        remark,
      })
      .then((data: unknown) => {
        this.setState({ isAppActioning: false });
        if (data) {
          Dialog.alert({
            content: _l('申请已提交'),
            confirmText: _l('确定'),
            onAction: () => {},
          });
        }
      }, () => this.setState({ isAppActioning: false }));
  };

  renderApplyJoinApp = () => {
    const { applyJoinAppVisible, remark } = this.state;

    return (
      <ApplyJoinAppPopup
        visible={applyJoinAppVisible}
        onClose={() => this.setState({ applyJoinAppVisible: false, remark: '' })}
      >
        <div className="bold mBottom10">{_l('申请加入应用')}</div>
        <Textarea
          minHeight={120}
          value={remark}
          onChange={(value: string) => this.setState({ remark: value })}
          placeholder={_l('填写申请说明')}
        />
        <div className="flexRow mTop16">
          <Button
            className="flex mRight6 Font14 bold textSecondary"
            onClick={() => this.setState({ applyJoinAppVisible: false, remark: '' })}
          >
            <span>{_l('取消')}</span>
          </Button>
          <Button className="flex mLeft6 Font14 bold" color="primary" onClick={this.handleAddAppApply}>
            {_l('申请加入')}
          </Button>
        </div>
      </ApplyJoinAppPopup>
    );
  };

  override render() {
    const { appStatus } = this.props;
    const { isAppActioning } = this.state;
    const info = STATUS_TO_TEXT[appStatus] || STATUS_TO_TEXT[2]!;

    if (appStatus === 300016) {
      return <RestrictAccessStatus />;
    }

    return (
      <div className="bgPrimary TxtCenter overflowHidden h100 flexRow alignItemsCenter justifyContentCenter">
        <div className="flex">
          <img src={info.src} className="InlineBlock" width="110" />
          <br />
          <p className="mTop25 mBottom25 TxtCenter textPrimary Font17 hintInfo">{info.text}</p>
          {appStatus === 4 && (
            <div>
              <Button
                style={{
                  '--border-radius': '24px',
                }}
                size="middle"
                loading={isAppActioning}
                color="primary"
                className="Font16"
                onClick={() => this.setState({ applyJoinAppVisible: true })}
              >
                {_l('申请加入')}
              </Button>
            </div>
          )}
        </div>

        {this.renderApplyJoinApp()}

        <Back
          icon="home"
          style={{ bottom: '20px' }}
          onClick={() => {
            window.mobileNavigateTo('/mobile/dashboard');
          }}
        />
      </div>
    );
  }
}
