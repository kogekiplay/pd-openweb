import { createRoot } from 'react-dom/client';
import styled from 'styled-components';
import { Icon } from 'ming-ui';
import preall from 'src/common/preall';
import PayHeader from '../payHeader';

const PayFailedWrap = styled.div`
  .failedWrap {
    margin-top: 80px;
    .failedCon {
      width: 800px;
      margin: 0 auto;
      padding: 40px var(--space-5);
      box-shadow: var(--shadow-md);
    }
    .failIcon {
      border: 2px solid var(--color-error);
      color: var(--color-error);
      font-size: var(--font-2xl);
      width: 45px;
      height: 45px;
      border-radius: 50%;
      text-align: center;
      line-height: 41px;
      display: inline-block;
    }
  }
`;

function PayFailed() {
  return (
    <PayFailedWrap>
      <PayHeader />
      <div className="failedWrap">
        <div className="failedCon TxtCenter">
          <div className="mBottom30">
            <span className="failIcon TxtMiddle">
              <Icon icon="delete" />
            </span>
            <span className="Font40 mLeft10 TxtMiddle">{_l('支付失败')}</span>
          </div>
          <div className="Font14 LineHeight30 mTop30">{_l('抱歉，您在支付中遇到异常问题！')}</div>
          <div className="Font14 LineHeight30">{_l('请尝试重新支付，或拨打400-665-6655联系顾问帮助支付。')}</div>
        </div>
      </div>
    </PayFailedWrap>
  );
}

const Comp = preall(PayFailed, { allowNotLogin: false });
const app = document.querySelector<HTMLElement>('#app');
if (!app) throw new TypeError('Missing payment failure mount node');
const root = createRoot(app);

root.render(<Comp />);
