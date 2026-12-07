import { Component } from 'react';
import _ from 'lodash';
import styled from 'styled-components';
import { LoadDiv } from 'ming-ui';
import DocumentTitle from 'ming-ui/components/DocumentTitle';
import payAjax from 'src/api/pay';
import { canPurchase } from 'src/components/checkPermission';
import genQrDataurl, { QRErrorCorrectLevel } from 'src/pages/worksheet/common/PrintQrBarCode/genQrDataurl';
import { pathCompletion } from 'src/utils/common';
import PayHeader from '../payHeader';

const WecharPayWrap = styled.div`
  padding-top: 60px;
  height: 100%;
  .payCon {
    width: 80%;
    height: calc(100% - 60px);
    display: flex;
    flex-direction: column;
    align-items: center;
    margin: var(--space-4) auto 0;
    background: var(--color-background-primary);
    .payInfo {
      width: 280px;
      text-align: left;
    }
    .payNum {
      width: 280px;
      text-align: left;
      margin: var(--space-4) 0 var(--space-6) 0;
    }
    .qrCode {
      width: 280px;
      height: 280px;
      background-color: var(--color-white);
      border: 1px solid var(--color-border-secondary);
      border-radius: var(--radius-sm);
      padding: 9px;
      box-sizing: border-box;
      position: relative;
      img {
        width: 260px;
        height: 260px;
      }
      .mask {
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        display: flex;
        flex-direction: column;
        justify-content: center;
        align-items: center;
        background: var(--color-background-card);
        color: var(--color-text-primary);
        z-index: 1;
      }
    }
    .payTxt {
      width: 280px;
      height: 50px;
      background: var(--color-success-solid);
      color: var(--color-white);
      text-align: center;
      line-height: 50px;
      font-size: 15px;
      font-weight: 600;
      margin-top: var(--space-5);
    }
  }
  .paySuccessContent {
    .successCon {
      margin: 80px auto 0;
      width: 800px;
      border-radius: var(--radius-sm);
      box-shadow: var(--shadow-md);
    }
  }
`;

interface PayState {
  qrCodeUrl: string;
  price: string | number;
  subject: string;
  loading: boolean;
  payState: string;
  disabledScan: boolean;
}

export default class WechatPay extends Component<{ match?: { params?: { projectId?: string; orderId?: string } } }, PayState> {
  declare timeInterval: NodeJS.Timeout | null;
  private paymentGeneration = 0;

  constructor(props: WechatPay['props']) {
    super(props);
    this.state = {
      qrCodeUrl: '',
      price: '',
      subject: '',
      loading: false,
      payState: '',
      disabledScan: false,
    };
    this.timeInterval = null;
  }
  override componentDidMount() {
    const { projectId } = _.get(this.props, 'match.params') || {};

    if (!projectId || !canPurchase({ projectId })) return;

    this.getQRCode();
  }
  override componentWillUnmount() {
    this.stopPolling();
  }

  private stopPolling() {
    ++this.paymentGeneration;
    if (this.timeInterval !== null) {
      clearInterval(this.timeInterval);
      this.timeInterval = null;
    }
  }

  // 获取微信支付二维码
  getQRCode = () => {
    this.stopPolling();
    const generation = this.paymentGeneration;
    const { projectId, orderId } = _.get(this.props, 'match.params') || {};
    this.setState({ loading: true, disabledScan: false });
    payAjax
      .weChatPay({
        projectId,
        orderNumber: orderId,
      })
      .then(
        res => {
          if (generation !== this.paymentGeneration) return;
          const { redirectUrl = '', price = '', subject, state } = res;
          const qrCodeUrl = genQrDataurl({
            width: 270,
            height: 270,
            value: redirectUrl,
            correctLevel: QRErrorCorrectLevel.H,
          });
          this.setState({ qrCodeUrl, price, subject, payState: state, loading: false }, () =>
            this.pollFetch(5000, generation),
          );
        },
        () => {
          if (generation === this.paymentGeneration) this.setState({ loading: false });
        },
      );
  };

  // 轮询获取订单状态
  pollFetch = (delayTime: number, generation = this.paymentGeneration) => {
    if (generation !== this.paymentGeneration) return;
    this.timeInterval = setInterval(() => this.getPayStatus(generation), delayTime);
  };

  getPayStatus = (generation = this.paymentGeneration) => {
    if (generation !== this.paymentGeneration) return;
    const { orderId, projectId } = _.get(this.props, 'match.params') || {};

    payAjax.weChatQueryOrder({ projectId, state: this.state.payState }).then(
      res => {
        if (generation !== this.paymentGeneration) return;
        if (res.resultCode === 0) {
          // 二维码过期
          this.stopPolling();
          this.setState({ disabledScan: true });
          return;
        }

        if (res.tradeStatus === 'SUCCESS') {
          // 支付成功
          this.stopPolling();
          window.open(pathCompletion(`/pay/success?orderId=${orderId}&payType=1`), '_self');
        }
      },
      () => {
        // 下一次轮询可重试。
      },
    );
  };

  override render() {
    const { qrCodeUrl, price, subject = '-', loading, disabledScan } = this.state;
    const { orderId = '-', projectId } = _.get(this.props, 'match.params') || {};

    return (
      <WecharPayWrap>
        <DocumentTitle title={subject} />
        <PayHeader projectId={projectId} title={_l('微信支付')} />
        {loading ? (
          <div className="payCon">
            <LoadDiv />
          </div>
        ) : (
          <div className="payCon">
            <div className="payInfo">
              <div className="Font17 bold mTop32 nowrap">{subject}</div>
              <div className="textSecondary">{_l('收款方：上海万企明道软件有限公司')}</div>
              <div className="textSecondary nowrap">{_l('订单号：%0', orderId)}</div>
            </div>
            <div className="payNum">
              <span className="Font24 bold">{_l('%0元', (price as number) / 100)}</span>
            </div>
            <div className="qrCode">
              <img src={qrCodeUrl} />
              {disabledScan && (
                <div className="mask Font16">
                  <div>{_l('二维码失效')}</div>
                  <div>{_l('请刷新页面')}</div>
                </div>
              )}
            </div>
            <div className="textSecondary mTop10">{_l('二维码有效期10分钟，过期请刷新页面')}</div>
            <div className="payTxt">{_l('请使用微信扫描二维码支付')}</div>
          </div>
        )}
      </WecharPayWrap>
    );
  }
}
