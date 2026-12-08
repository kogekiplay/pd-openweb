// 聚合支付 创建商户
import { Component, Fragment } from 'react';
import { shallowEqual } from 'react-redux';
import cx from 'classnames';
import _ from 'lodash';
import styled from 'styled-components';
import { Button, Checkbox, Icon, LoadDiv, Qr } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import paymentAjax from 'src/api/payment';
import WeChatServiceAccount from 'src/components/WeChatServiceAccountsDialog';
import { StepsWrap } from 'src/pages/Admin/pay/components/StepsWrap';
import aliQrCode from 'src/pages/Admin/pay/images/aliQrCode.png';
import wechatQrCode from 'src/pages/Admin/pay/images/wechatQrCode.png';
import { STEPS } from '../../config';
import './createMerchant.less';

const DivideLine = styled.div`
  width: 1px;
  border-right: 1px solid var(--color-border-secondary);
  margin: -24px 34px 0 30px;
`;

const IconWrap = styled.div`
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--radius-sm);
  color: var(--color-white);
  margin-right: 10px;
  &.wechatBgColor {
    background: var(--color-success-solid);
  }
  &.aliBgColor {
    background: var(--color-primary);
  }
`;

const Erweima = styled.div`
  width: 200px;
  border: 1px solid var(--color-border-secondary);
  border-radius: var(--radius-md);
  box-sizing: border-box;
  overflow: hidden;
  img {
    display: inline-block;
    width: 100%;
    height: 100%;
  }
`;

const Description = styled.div`
  background: var(--color-primary-6);
  border-radius: var(--radius-sm);
  padding: var(--space-2) 10px;
  margin-bottom: var(--space-5);
  color: var(--color-text-title);
`;

// 聚合支付
type AbortableMerchantRequest = { abort?: () => void };

export default class CreateJxqfMerchant extends Component<any, any> {
  declare timeInterval: NodeJS.Timeout | null;
  declare promise: ApiResult | null;
  private pendingRequests = new Set<AbortableMerchantRequest>();

  constructor(props) {
    super(props);
    this.state = {
      step: props.createStep || 0,
      aliPayStatus: !_.isUndefined(_.get(props, 'currentMerchantInfo.aliPayStatus'))
        ? _.get(props, 'currentMerchantInfo.aliPayStatus')
        : 1,
      wechatPayStatus: !_.isUndefined(_.get(props, 'currentMerchantInfo.wechatPayStatus'))
        ? _.get(props, 'currentMerchantInfo.wechatPayStatus')
        : 1,
      merchantId: (props.currentMerchantInfo || {}).id,
      merchantStatus: (props.currentMerchantInfo || {}).status,
      loading: false,
      merchant: {},
      weChatServiceAccounts: [], // 微信服务号列表
      currentWeChatServiceAccount: { appId: _.get(props, 'currentMerchantInfo.merchantPayConfigInfo.appId') }, // 当前选中的服务号
    };
    this.timeInterval = null;
    this.promise = null;
  }

  override componentDidMount() {
    const { merchantStatus } = this.state;
    const { currentMerchantInfo } = this.props;

    if (!_.isEmpty(currentMerchantInfo)) {
      this.getMerchant({ isPoll: merchantStatus === 0 ? true : false });
    }
  }

  override componentDidUpdate(prevProps) {
    if (!shallowEqual(prevProps, this.props)) {
      if (this.props.createStep !== prevProps.createStep) {
        this.setState({
          step: this.props.createStep,
        });
      }
    }
  }

  override componentWillUnmount() {
    clearInterval(this.timeInterval);
    for (const request of this.pendingRequests) this.cancelRequest(request);

    this.props.getDataList();
  }

  private cancelRequest(request: AbortableMerchantRequest) {
    if (this.pendingRequests.delete(request)) request.abort?.();
  }

  private observeRequest<T>(
    request: Promise<T> & AbortableMerchantRequest,
    onSuccess: (result: T) => void,
    onFailure?: () => void,
  ) {
    this.pendingRequests.add(request);
    void request.then(
      result => {
        if (this.pendingRequests.delete(request)) onSuccess(result);
      },
      () => {
        if (this.pendingRequests.delete(request)) onFailure?.();
      },
    );
  }

  // 获取商户信息
  getMerchant = ({ isPoll, isOpen } = {}) => {
    const { projectId } = this.props;
    const { merchantId } = this.state;
    this.setState({ loading: true });

    this.observeRequest(
      paymentAjax.getMerchant({
        projectId,
        merchantId,
      }),
      res => {
        this.setState({
          merchant: res,
          loading: false,
          merchantId: res.id,
          aliPayStatus: res.aliPayStatus,
          wechatPayStatus: res.wechatPayStatus,
          merchantStatus: res.status,
          currentWeChatServiceAccount: { appId: _.get(res, 'merchantPayConfigInfo.appId') },
        });
        if (res.status === 3) {
          this.setState({ step: 3 });
          return;
        }

        if (isPoll && res.status === 0) {
          this.pollGetMerchantStatus({ merchantId: res.id, merchantNo: res.merchantNo });
        }

        if (isOpen) {
          this.updateMerchantStatus({ merchantId: res.id, merchantNo: res.merchantNo, status: 2 });
        }
      },
      () => this.setState({ loading: false }),
    );
  };

  // 更新商户状态
  updateMerchantStatus = ({ merchantNo, status } = {}) => {
    const { projectId, updateCurrentMerchant = () => {} } = this.props;
    const { merchant } = this.state;
    this.observeRequest(
      paymentAjax.editMerchantStatus({
        projectId,
        merchantNo,
        status,
      }),
      res => {
        if (res) {
          updateCurrentMerchant({ ...merchant, status });
        }
      },
    );
  };

  // 轮询获取商户状态
  pollGetMerchantStatus = ({ merchantId, merchantNo } = {}) => {
    const { projectId } = this.props;
    const { step } = this.state;

    clearInterval(this.timeInterval ?? undefined);
    this.timeInterval = setInterval(() => {
      if (this.promise) this.cancelRequest(this.promise);

      // 原来存的是 .then() 返回的新 Promise，它没有 abort，上面「先取消上一次轮询请求」从来没生效过
      this.promise = paymentAjax.getMerchantStatus({
        projectId,
        merchantId,
        merchantNo,
      });
      this.observeRequest(this.promise, res => {
        if (res === 1) {
          this.getMerchant();
        }

        if (res) {
          clearInterval(this.timeInterval);
          this.setState({ merchantStatus: res, step: _.includes([1, 2], res) ? 2 : res === 3 ? res : step });
        }
      });
    }, 5000);
  };

  // 创建商户
  createMerchant = () => {
    const { projectId, merchantPaymentChannel, updateCurrentMerchant = () => {} } = this.props;
    const {
      aliPayStatus,
      wechatPayStatus,
      merchantId,
      merchantStatus,
      merchant = {},
      currentWeChatServiceAccount,
    } = this.state;
    const isNewCreate = _.isEmpty(merchant);

    if (!aliPayStatus && !wechatPayStatus) {
      alert(_l('请选择支付渠道'), 2);
      return;
    }

    if (isNewCreate) {
      this.observeRequest(
        paymentAjax.createMerchant({
          projectId,
          aliPayStatus: aliPayStatus ? 1 : 0,
          wechatPayStatus: wechatPayStatus ? 1 : 0,
          merchantPaymentChannel,
          merchantPayConfigInfo: currentWeChatServiceAccount?.appId
            ? { appId: currentWeChatServiceAccount?.appId }
            : undefined,
        }),
        res => {
          if (res.merchantNo) {
            this.setState(
              {
                merchantStatus: 0,
                step: 1,
                merchantId: res.merchantNo,
                merchant: { ...merchant, aliPayStatus: aliPayStatus ? 1 : 0, wechatPayStatus: wechatPayStatus ? 1 : 0 },
              },
              () => this.getMerchant({ isPoll: true }),
            );
          }
        },
      );
    } else {
      const successCallback = () => {
        this.setState(
          {
            step: _.includes([1, 2], merchantStatus) ? 2 : merchantStatus === 3 ? 3 : 1,
            merchant: {
              ...merchant,
              aliPayStatus: aliPayStatus ? 1 : 0,
              wechatPayStatus: wechatPayStatus ? 1 : 0,
              merchantPayConfigInfo: { ...merchant?.merchantPayConfigInfo, ...currentWeChatServiceAccount },
            },
          },
          () => this.state.step === 1 && this.pollGetMerchantStatus({ merchantId, merchantNo: merchant.merchantNo }),
        );
        updateCurrentMerchant({
          ...merchant,
          aliPayStatus: aliPayStatus ? 1 : 0,
          wechatPayStatus: wechatPayStatus ? 1 : 0,
        });
      };

      if (
        merchantId === merchant?.id &&
        aliPayStatus === merchant?.aliPayStatus &&
        wechatPayStatus === merchant?.wechatPayStatus &&
        currentWeChatServiceAccount?.appId === merchant?.merchantPayConfigInfo?.appId
      ) {
        successCallback();
        return;
      }

      this.observeRequest(
        paymentAjax.editMerchantPayStatus({
          merchantId,
          projectId,
          aliPayStatus: aliPayStatus ? 1 : 0,
          wechatPayStatus: wechatPayStatus ? 1 : 0,
          merchantPayConfigInfo: currentWeChatServiceAccount?.appId
            ? { appId: currentWeChatServiceAccount?.appId }
            : undefined,
        }),
        res => {
          if (res) {
            successCallback();
          }
        },
      );
    }
  };

  override render() {
    const { projectId, createStep, onClose = () => {} } = this.props;
    const {
      step,
      aliPayStatus,
      wechatPayStatus,
      merchant = {},
      loading,
      merchantId,
      merchantStatus,
      weChatServiceAccounts,
      currentWeChatServiceAccount,
    } = this.state;
    const { publicFormUrl, signUrl } = merchant;
    const description = (_.find(STEPS, (_item, index) => step === index) || {}).description;

    return (
      <Fragment>
        <div className="orgManagementHeader">
          <div className="createMerchantHeader bold Font17">
            <Icon icon="backspace" className="Font22 hoverColorPrimary pointer mRight10" onClick={onClose} />
            {_l('聚合支付')}
          </div>
        </div>
        <div className="orgManagementContent flexRow">
          <StepsWrap
            className={_.includes([0, 1, 2, 3], merchantStatus) ? 'isFinished' : ''}
            orientation="vertical"
            current={step}
            onChange={current => {
              this.setState({ step: current });
              if (current === 0) {
                clearInterval(this.timeInterval);
                this.setState({
                  wechatPayStatus:
                    merchantStatus == 3 && _.isEmpty(merchant) ? wechatPayStatus : merchant.wechatPayStatus,
                  aliPayStatus: merchantStatus == 3 && _.isEmpty(merchant) ? aliPayStatus : merchant.aliPayStatus,
                });
              }

              if (current === 1) {
                this.pollGetMerchantStatus({ merchantId, merchantNo: merchant.merchantNo });
              }
            }}
            items={STEPS.map((item, index) => ({
              key: index,
              className: cx({
                customTail:
                  (merchantStatus === 0 && index === 1) || (_.includes([1, 2], merchantStatus) && index === 2),
              }),
              title: item.title,
              disabled:
                (merchantStatus === 0 && _.includes([2, 3], index)) ||
                (_.includes([1, 2], merchantStatus) && _.includes([1, 3], index)) ||
                (merchantStatus === 3 && _.includes([1, 2], index)) ||
                (createStep === 0 && !merchantId)
                  ? true
                  : false,
              // antd 5 收紧了 status 类型，'' 不再合法；v4 下 '' 走的就是默认的 wait
              status:
                createStep === 0 && !merchantId && index === 0
                  ? 'wait'
                  : (merchantStatus === 0 && _.includes([0, 1], index)) ||
                      (_.includes([1, 2], merchantStatus) && _.includes([0, 1, 2], index)) ||
                      merchantStatus === 3
                    ? step !== index
                      ? 'finish'
                      : 'wait'
                    : 'wait',
            }))}
          />
          <DivideLine />
          <div className="flex">
            <Description>
              {!description ? (
                <Fragment>
                  <div>
                    {_l(
                      '1、启用应用内的支付功能必须要先在组织后台申请商户号并完成签约。商户签约是由第三方支付公司提供。',
                    )}
                  </div>
                  <div>
                    {_l(
                      '2、商户签约是验证收款商户合规性的基本流程，请完成以下四步操作，并依法依规提供真实有效的信息。',
                    )}
                  </div>
                  <div>
                    {_l(
                      '3、已经通过其他支付平台拥有支付宝和微信商户号的企业如果要使用本平台收款依然需要重新完成商户签约。',
                    )}
                  </div>
                </Fragment>
              ) : (
                description
              )}
            </Description>
            {loading ? (
              <LoadDiv />
            ) : step == 0 ? (
              <Fragment>
                <div className="Font17 bold mBottom24">{_l('选择支付渠道')}</div>
                <div className="flexRow alignItemsCenter mBottom20">
                  <Checkbox
                    className="mRight6"
                    checked={aliPayStatus}
                    onClick={(checked: boolean) => this.setState({ aliPayStatus: checked ? 0 : 1 })}
                  />
                  <IconWrap className="aliBgColor">
                    <Icon icon="order-alipay" className="Font24" />
                  </IconWrap>
                  <span className="Font15">{_l('支付宝')}</span>
                </div>
                <div className="flexRow alignItemsCenter mBottom10">
                  <Checkbox
                    className="mRight6"
                    disabled={!currentWeChatServiceAccount?.appId || _.isEmpty(weChatServiceAccounts)}
                    checked={wechatPayStatus}
                    onClick={(checked: boolean) => this.setState({ wechatPayStatus: checked ? 0 : 1 })}
                  />
                  <IconWrap className="wechatBgColor">
                    <Icon icon="wechat_pay" className="Font24" />
                  </IconWrap>
                  <span className="Font15">{_l('微信')}</span>
                  <Tooltip title={_l('微信服务号主体必须与创建商户的主体一致')}>
                    <Icon icon="info" className="textTertiary mLeft6 Font16" />
                  </Tooltip>
                </div>
                <div>
                  <WeChatServiceAccount
                    className="mLeft30"
                    projectId={projectId}
                    noRequest={!!weChatServiceAccounts.length}
                    selectedServiceAppId={currentWeChatServiceAccount?.appId}
                    weChatServiceAccounts={weChatServiceAccounts}
                    updateWeChatServiceInfo={({ weChatServiceAccounts, service = {} }) => {
                      this.setState({
                        weChatServiceAccounts,
                        currentWeChatServiceAccount: { ...currentWeChatServiceAccount, appId: service.appId },
                        wechatPayStatus: _.isEmpty(merchant) ? !_.isEmpty(service) : merchant.wechatPayStatus,
                      });
                    }}
                  />
                </div>

                <Button
                  type="primary"
                  className="mTop20"
                  radius
                  onClick={this.createMerchant}
                >
                  {_l('下一步')}
                </Button>
              </Fragment>
            ) : step === 1 ? (
              <Fragment>
                <div className="Font17 bold mBottom24">{_l('申请商户号')}</div>
                {publicFormUrl && (
                  <iframe
                    style={{ width: '100%', height: '100%', border: 0, margin: 0, padding: 0 }}
                    src={`${publicFormUrl}&header=no&bg=no&footer=no&statusExtra=no&submit=left&cover=no`}
                  ></iframe>
                )}
              </Fragment>
            ) : step === 2 ? (
              <Fragment>
                {merchantStatus === 2 ? (
                  <Fragment>
                    <div className="Font17 bold mBottom10 flex">
                      <Icon icon="wait" className="mRight8 textTertiary Font20" />
                      {_l('支付渠道配置中，等耐心等待1-2 个工作日')}
                    </div>
                    <div className="Font12 textTertiary pLeft30">
                      {_l('如有疑问请联系您的专属顾问或客服电话：400-665-6655')}
                    </div>
                  </Fragment>
                ) : (
                  <Fragment>
                    <div className="Font17 bold mBottom24">
                      {_l('开通支付')}
                      {signUrl && (
                        <Tooltip
                          color="var(--color-background-card)"
                          placement="bottom"
                          title={
                            <div
                              className="textPrimary mTop3 mBottom3"
                              style={{
                                background: 'var(--color-white)',
                                padding: 'var(--space-2)',
                                borderRadius: 'var(--radius-xs)',
                              }}
                            >
                              <Qr content={signUrl} width={110} height={110} />
                            </div>
                          }
                        >
                          <span className="Hand whiteWrap">
                            <Icon icon="phone" className="mLeft10 Font20 textTertiary" />
                          </span>
                        </Tooltip>
                      )}
                    </div>
                    <Button className="pLeft24 pRight24" onClick={() => window.open(signUrl)}>
                      {_l('前往中投支付')} <Icon icon="arrow_forward" className="mLeft2" />
                    </Button>
                  </Fragment>
                )}
              </Fragment>
            ) : step === 3 ? (
              <Fragment>
                <div className="Font17 bold mBottom16">{_l('支付意愿认证')}</div>
                <div className="flexRow Font15">
                  {wechatPayStatus ? (
                    <div className="mRight60">
                      <div className="mBottom12 flexRow alignItemsCenter">
                        <IconWrap className="wechatBgColor">
                          <Icon icon="wechat_pay" className="Font24" />
                        </IconWrap>
                        <span>{_l('微信')}</span>
                      </div>
                      <Erweima>
                        <img src={wechatQrCode} />
                      </Erweima>
                    </div>
                  ) : (
                    ''
                  )}
                  {aliPayStatus ? (
                    <div>
                      <div className="mBottom12 flexRow alignItemsCenter">
                        <IconWrap className="aliBgColor">
                          <Icon icon="order-alipay" className="Font24" />
                        </IconWrap>
                        <span>{_l('支付宝')}</span>
                      </div>
                      <Erweima>
                        <img src={aliQrCode} />
                      </Erweima>
                    </div>
                  ) : (
                    ''
                  )}
                </div>
              </Fragment>
            ) : (
              ''
            )}
          </div>
        </div>
      </Fragment>
    );
  }
}
