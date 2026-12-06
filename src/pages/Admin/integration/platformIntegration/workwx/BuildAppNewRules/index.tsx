import { Component } from 'react';
import { shallowEqual } from 'react-redux';
import _ from 'lodash';
import styled from 'styled-components';
import { Button, Icon, LoadDiv } from 'ming-ui';
import workWeiXinAjax from 'src/api/workWeiXin.js';
import { checkClearIntergrationData } from '../../utils';
import gearImg from '../img/gear.gif';
import wechatIcon from '../img/wechat_work.png';

const BuildAppBox = styled.div`
  padding: 15px var(--space-8) 0;
  .stepOneContent {
    width: 480px;
    text-align: center;
    margin: 90px auto 0;
    .iconContainer {
      width: 220px;
      height: 58px;
      margin: 0 auto 55px;
      display: flex;
      justify-content: space-between;
      .icon1 {
        width: 58px;
        background: var(--color-primary);
        border-radius: 50%;
        text-align: center;
        .icon {
          font-size: 36px;
          line-height: 58px;
          color: var(--color-white);
        }
      }
      .icon2 {
        .icon {
          font-size: 27px;
          color: var(--color-text-disabled);
          line-height: 58px;
        }
      }
      .icon3 {
        img {
          height: 58px;
        }
      }
    }
    .erweima {
      width: 220px;
      height: 220px;
      margin: 0 auto 39px;
      display: flex;
      justify-content: center;
      align-items: center;
      img {
        width: 100%;
        height: 100%;
      }
    }
    .tip {
      font-size: 32px;
      font-weight: 600;
      margin-bottom: 25px;
    }
    .subTip {
      font-size: 17px;
    }
  }
  .title {
    font-size: var(--font-2xl);
    font-weight: 600;
  }
  .subTitle {
    font-size: var(--font-sm);
    color: var(--color-text-tertiary);
  }
  .confirmBtn {
    width: 132px;
    height: 36px;
    line-height: 36px;
    background: var(--color-primary-solid);
    opacity: 1;
    border-radius: var(--radius-pill);
    color: var(--color-on-primary);
    font-size: var(--font-md);
    font-weight: 600;
    margin-top: 36px;
  }
  .line {
    width: 100%;
    border-top: 1px solid var(--color-border-secondary);
    height: 0;
    margin-bottom: 40px;
  }

  .dataSynInfo {
    color: var(--color-text-secondary);
    font-size: var(--font-sm);
    margin-right: var(--space-2);
  }

  .w130 {
    width: 130px;
  }
  .w140 {
    width: 140px;
  }
  .linkTxt {
    font-size: var(--font-sm);
    color: var(--color-primary-text);
    cursor: pointer;
  }
  .BoldText {
    color: var(--color-text-title);
    font-weight: 600;
  }
`;

const StepTwo = styled.div`
  width: 452px;
  margin: 0 auto;
  text-align: center;
  padding-top: 150px;
  .gearImg {
    width: 120px;
    margin-bottom: 29px;
  }
  .title {
    margin-bottom: 15px;
  }
  .gray9e {
    color: var(--color-text-tertiary);
  }
`;

export interface BuildAppNewRulesState {
  step: number;
  isLoading: boolean;
  url?: string | undefined;
}

interface BuildAppNewRulesProps {
  status?: number | undefined;
  editWXProjectSettingStatus?: unknown;
  isPassApply?: boolean | undefined;
  stepRender?: (() => React.ReactNode) | undefined;
  projectId: string;
}

export default class BuildAppNewRules extends Component<BuildAppNewRulesProps, BuildAppNewRulesState> {
  constructor(props: BuildAppNewRulesProps) {
    super(props);
    this.state = {
      step: props.status === 0 ? 2 : 1,
      isLoading: false,
    };
  }

  override componentDidMount() {
    this.props.status !== 0 && this.geterwima();
  }

  // 获取二维码链接

  override componentDidUpdate(prevProps: BuildAppNewRulesProps) {
    if (!shallowEqual(prevProps, this.props)) {
      if (!_.isEqual(prevProps.status, this.props.status)) {
        this.setState({
          step: this.props.status === 0 ? 2 : 1,
        });
      }
    }
  }

  // 获取二维码链接
  geterwima = () => {
    this.setState({ isLoading: true });
    workWeiXinAjax.getWorkWXAlternativeAppScanCodeUrl({ projectId: this.props.projectId }).then(res => {
      this.setState({
        url: res ? md.global.Config.AjaxApiUrl + `code/CreateQrCodeImage?url=${res}&download=true` : '',
        isLoading: false,
      });
    });
  };

  // 确认授权
  confirmAuthorize = () => {
    workWeiXinAjax
      .editWorkWXAlternativeAppStatus({
        projectId: this.props.projectId,
      })
      .then(res => {
        if (res) {
          this.setState({ step: 2 });
        } else {
          alert(_l('失败'), 2);
        }
      });
  };
  renderStepOne = () => {
    let { url = '', isLoading } = this.state;
    return (
      <div className="stepOneContent">
        <div className="iconContainer">
          <div className="icon1">
            <Icon icon="widgets" />
          </div>
          <div className="icon2">
            <Icon icon="swap_horiz" />
          </div>
          <div className="icon3">
            <img src={wechatIcon} />
          </div>
        </div>
        <div className="erweima">{isLoading ? <LoadDiv /> : <img src={url} />}</div>

        <div className="tip">
          {window.platformENV.isPlatform && !window.platformENV.isOverseas && !window.platformENV.isLocal
            ? _l('将明道云应用安装企业微信工作台')
            : _l('将应用安装企业微信工作台')}
        </div>

        <div className="subTip">{_l('企业微信管理员扫码并完成授权')}</div>
        <Button
          className="confirmBtn"
          onClick={() => {
            checkClearIntergrationData({
              projectId: this.props.projectId,
              onSave: this.confirmAuthorize,
            });
          }}
        >
          {_l('确认')}
        </Button>
      </div>
    );
  };

  renderStepTwo = () => {
    return (
      <StepTwo>
        <img className="gearImg" src={gearImg} />
        <div className="title">{_l('应用开发中')}</div>
        <div className="gray9e">{_l('授权完成后应用进入开发阶段')}</div>
        <div className="gray9e">{_l('请务必联系对接顾问完成通讯录授权，')}</div>
      </StepTwo>
    );
  };

  override render() {
    let { step } = this.state;
    return (
      <BuildAppBox>
        {step === 1 && this.renderStepOne()}
        {step === 2 && this.renderStepTwo()}
      </BuildAppBox>
    );
  }
}
