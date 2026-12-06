import type { FocusEvent } from 'react';
import { useRef, useState } from 'react';
import { Button, Popup } from 'antd-mobile';
import cx from 'classnames';
import _ from 'lodash';
import styled from 'styled-components';
import { FunctionWrap, Input } from 'ming-ui';
import paymentAjax from 'src/api/payment';

const Wrap = styled(Popup)`
  .popupContent {
    padding: var(--space-6) var(--space-5) var(--space-2);
    border-top-left-radius: var(--radius-lg);
    border-top-right-radius: var(--radius-lg);
  }
`;

const InputWrap = styled.div`
  border: 1px solid var(--color-border-secondary);
  border-radius: var(--radius-sm);
  &.focusWrap {
    border: 1px solid var(--color-primary);
  }
  .ming.Input {
    border: none;
    &::placeholder {
      color: var(--color-text-disabled);
    }
  }
`;

interface RefundDecisionProps {
  visible?: boolean | undefined;
  status?: number | undefined;
  amount?: string | number | undefined;
  onClose?: (() => void) | undefined;
  onOk?: (() => void) | undefined;
}

interface RefundProps {
  visible?: boolean | undefined;
  amount?: string | number | undefined;
  max?: string | number | undefined;
  projectId?: string | undefined;
  merchantNo?: string | undefined;
  orderId?: string | undefined;
  merchantOrderId?: string | undefined;
  taxAmount?: string | number | undefined;
  description?: string | undefined;
  refundSourceType?: number | string | undefined;
  viewId?: string | undefined;
  onClose?: (() => void) | undefined;
  refundSuccuss?: (() => void) | undefined;
}

function AgreeOrRefuseRefund(props: RefundDecisionProps) {
  const { visible, status, amount, onClose = () => {}, onOk = () => {} } = props;
  const isRefund = status === 4;

  return (
    <Wrap bodyClassName="popupContent" visible={visible} onClose={onClose}>
      <div className="Font17 bold mBottom16">{isRefund ? _l('是否拒绝退款?') : _l('是否同意退款?')}</div>
      <div className="Font12 textTertiary mBottom24">
        {isRefund ? '' : _l('同意退款后，申请的退款金额 ¥%0 将原路退回到用户账户中', amount)}
      </div>
      <div className="flexRow">
        <Button className="flex mRight5 Font14 bold textSecondary" onClick={onClose}>
          <span>{_l('取消')}</span>
        </Button>
        <Button
          className="flex mLeft5 Font14 bold"
          color={isRefund ? 'danger' : 'primary'}
          onClick={() => {
            onClose();
            onOk();
          }}
        >
          {isRefund ? _l('拒绝') : _l('同意')}
        </Button>
      </div>
    </Wrap>
  );
}

export const agreeOrRefuseRefundConfirm = (props: RefundDecisionProps) => FunctionWrap(AgreeOrRefuseRefund, props);

function RefundConfirm(props: RefundProps) {
  const {
    visible,
    max = 0,
    projectId,
    merchantNo,
    orderId,
    merchantOrderId,
    taxAmount,
    description,
    refundSourceType,
    viewId,
    onClose = () => {},
    refundSuccuss = () => {},
  } = props;
  const [amount, setAmount] = useState(props.amount);
  const [isFocus, setIsFocus] = useState(false);
  const inputRef = useRef<any>(undefined);

  const onChange = (value: string) => {
    let val = value
      .replace(/[^-\d.]/g, '')
      .replace(/^\./g, '')
      .replace(/^-/, '$#$')
      .replace(/-/g, '')
      .replace('$#$', '-')
      .replace(/^-\./, '-')
      .replace('.', '$#$')
      .replace(/\./g, '')
      .replace('$#$', '.');

    if (val === '.') {
      val = '';
    }

    setAmount(val);
  };

  const onBlur = (e: FocusEvent<HTMLInputElement>) => {
    setIsFocus(false);
    if (e.target.value) {
      setAmount(parseFloat(e.target.value).toFixed(3).slice(0, -1));
    }
  };

  // 确认退款
  const onOk = () => {
    if (_.isUndefined(amount)) {
      alert(_l('请输入退款金额'), 2);
      return;
    }

    if (Number(amount) <= 0) {
      alert(_l('至少退款0.01元'), 2);
      return;
    }

    if (Number(amount) > (max as number)) {
      alert(_l('金额大于可退款额，请重新输入'), 2);
      return;
    }

    onClose();
    paymentAjax
      .applyRefund({
        projectId,
        merchantNo,
        orderId,
        merchantOrderId,
        amount,
        taxFee: taxAmount,
        description,
        refundSourceType,
        viewId,
      })
      .then(res => {
        if (res) {
          alert(_l('操作成功'));
          refundSuccuss();
        } else {
          alert(_l('操作失败'), 2);
        }
      });
  };

  return (
    <Wrap bodyClassName="popupContent" visible={visible} onClose={onClose}>
      <div className="Font17 bold mBottom16 Red">{_l('您是否确定退款?')}</div>
      <div className="bold mBottom10">{_l('退款金额')}</div>
      <InputWrap className={cx('flexRow alignItemsCenter pRight16 mBottom24', { focusWrap: isFocus })}>
        <Input
          ref={inputRef}
          className="flex"
          value={!isFocus && (amount || amount === 0) ? _l('%0元', amount) : amount}
          placeholder={isFocus ? undefined : _l('最多可退款%0元', max)}
          onChange={onChange}
          onBlur={onBlur}
          onFocus={() => setIsFocus(true)}
        />
        <div className="Hand colorPrimary hoverColorPrimary Font14" onClick={() => setAmount((max as number) > 0 ? max : 0)}>
          {_l('全部退款')}
        </div>
      </InputWrap>
      <div className="flexRow">
        <Button className="flex mRight5 Font14 bold textSecondary" onClick={onClose}>
          <span>{_l('取消')}</span>
        </Button>
        <Button className="flex mLeft5 Font14 bold" color="danger" onClick={onOk}>
          {_l('退款')}
        </Button>
      </div>
    </Wrap>
  );
}

export const refundConfirmFunc = (props: RefundProps) => FunctionWrap(RefundConfirm, props);
