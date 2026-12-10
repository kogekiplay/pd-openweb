import React, { lazy, Suspense } from 'react';
import _ from 'lodash';
import moment from 'moment';
import PropTypes from 'prop-types';
import styled from 'styled-components';
import { RichText } from 'ming-ui';
import { Hr } from 'worksheet/components/Basics';
import FixedContent from 'src/components/FixedContent';
import { INVOICE_STATUS } from 'src/pages/invoice/constant';
import { getRequest } from 'src/utils/common';
import { renderText } from 'src/utils/control';
import { FILL_STATUS } from './enum';
import { canViewFilledRecords } from './action';
import { PublicInvoiceButton } from './payment';
import { canSubmitByLimitFrequency } from './utils';

interface RequestQuery {
  statusAll?: string | undefined;
  statusExtra?: string | undefined;
}

const FilledRecord = lazy(() => import('./FilledRecord'));

const Con = styled.div`
  height: 100%;
  justify-content: center;
  align-items: center;
  display: flex;
  text-align: center;
  padding: 100px 0 0 0;

  .unusualContentWrap {
    padding-bottom: 100px;
    .unusualContent {
      box-shadow: none !important;
    }
  }
  .invoiceBtn {
    width: fit-content;
    margin: 0 auto;
    display: flex;
    align-items: center;
    height: 36px;
    padding: 0 var(--space-4);
    border-radius: var(--radius-sm);
    background-color: var(--color-background-secondary);
    cursor: pointer;
    &:hover {
      color: var(--color-primary-text);
      i {
        color: var(--color-primary) !important;
      }
    }
  }
`;
const Tip1 = styled.div`
  font-size: var(--font-3xl);
  font-weight: 500;
  padding: 0 var(--space-5);
`;
const Tip2 = styled.div`
  font-size: 15px;
`;
const Receipt = styled.div`
  word-break: break-all;
  font-size: var(--font-md);
  color: var(--color-text-secondary);
  text-align: left;
  padding: 0 50px;
  white-space: pre-line;
  min-height: 200px;
  width: 100%;
  box-sizing: border-box;
  overflow: auto;
  ol,
  ul {
    list-style-position: outside;
    list-style: decimal;
    margin-left: var(--space-4);
  }
  img {
    max-width: 100%;
  }
`;

function getIcon(status: string, worksheetId: string | undefined) {
  if (!worksheetId) {
    return { icon: 'icon-cancel', color: 'var(--color-error)' };
  }

  if (status === FILL_STATUS.COMPLETED) {
    return { icon: 'icon-check_circle', color: 'var(--color-success)' };
  }

  return { icon: 'icon-error1', color: 'var(--color-warning)' };
}

function getTip(worksheetId: string, status: string) {
  if (!worksheetId) {
    return _l('你访问的表单不存在');
  }

  switch (status) {
    case FILL_STATUS.CLOSE:
      return _l('你访问的表单已停止数据收集！');
    case FILL_STATUS.NOT_OPEN:
      return _l('你访问的表单暂未开放！');
    case FILL_STATUS.ONLY_WECHAT_FILL:
      return _l('此表单仅限在微信客户端中填写');
    case FILL_STATUS.NO_PROJECT_USER:
      return _l('此表单仅限本组织用户填写');
    case FILL_STATUS.FILL_TIMES_LIMIT:
      return _l('表单填写次数已达上限');
    default:
      return '';
  }
}

const StatusIcon = ({ status, worksheetId }: { worksheetId?: string; [key: string]: any }) => {
  return (
    <i
      className={`icon ${getIcon(status, worksheetId!).icon}`}
      style={{ fontSize: 80, color: getIcon(status, worksheetId!).color }}
    ></i>
  );
};

StatusIcon.propTypes = { status: PropTypes.string };

export default function NotFillStatus(props: { status: string; publicWorksheetInfo: ApiPayload; onRefill: ApiPayload; formData: ApiPayload; rules: ApiPayload; fillData: ApiPayload; submitRes: ApiPayload }) {
  const { status, publicWorksheetInfo, onRefill, formData, rules, fillData = [], submitRes = {} } = props;
  const { isPaySuccessAddRecord, isOpenInvoice, orderId, amount } = submitRes || {};
  const {
    worksheetId,
    name,
    limitWriteFrequencySetting,
    receipt,
    linkSwitchTime = {},
    shareId,
    fixRemark,
    extendDatas,
  } = publicWorksheetInfo;
  const canSubmitByLimit = canSubmitByLimitFrequency(shareId, limitWriteFrequencySetting);
  const canViewHistory = canViewFilledRecords(publicWorksheetInfo);
  const request = getRequest() as ReturnType<typeof getRequest> & RequestQuery;
  const afterSubmit = safeParse(extendDatas?.afterSubmit);

  const handleReceive = () => {
    const text = afterSubmit.content || '';
    const output = text.replace(/#\{([^}]+)\}/g, (_match: unknown, controlId: string) => {
      const control = _.find(fillData, l => l.controlId === controlId) || {};

      if (control.type === 14 && control.value && !_.isArray(safeParse(control.value))) {
        const fileValue = _.get(safeParse(control.value), 'attachments');
        fileValue &&
          fileValue.forEach((l: { ext: ApiPayload; fileExt: ApiPayload; originalFilename: string; originalFileName: string }) => {
            l.ext = l.fileExt;
            l.originalFilename = l.originalFileName;
          });
        control.value = JSON.stringify(fileValue);
      }

      //公式控件有默认值(单数值)时回执中显示
      if (
        control.type === 31 &&
        _.isUndefined(control.value) &&
        control.dataSource &&
        /^[\d.]+$/.test(control.dataSource)
      ) {
        control.value = control.dataSource;
      }

      return control ? renderText(control) : '';
    });
    return output;
  };

  if (request.statusAll === 'no') {
    return null;
  }

  return (
    <Con className="notFillStatus">
      {status === FILL_STATUS.FIXED ? (
        <FixedContent showLeftSkeleton={false} appPkg={{ fixRemark }} hideFixAccount={true} />
      ) : (
        <div style={{ width: '100%' }}>
          <StatusIcon status={status} worksheetId={worksheetId} />
          {status === FILL_STATUS.COMPLETED ? (
            <Tip1 className="mTop10">{isPaySuccessAddRecord ? _l('支付成功，表单已提交') : _l('表单提交成功')}</Tip1>
          ) : (
            worksheetId && name && <Tip1 className="mTop10">{name}</Tip1>
          )}
          {getTip(worksheetId, status) && <Tip2 className="mTop8">{getTip(worksheetId, status)}</Tip2>}
          {status === FILL_STATUS.NOT_OPEN && (
            <Tip2 className="mTop8">
              {_l('表单将于') + moment(linkSwitchTime.startTime).format('YYYY年MM月DD日 HH:mm') + _l('开放填写')}
            </Tip2>
          )}

          {isPaySuccessAddRecord && (
            <PublicInvoiceButton
              icon="wysiwyg"
              className="invoiceBtn mTop20 bold"
              orderInfo={{ orderId, orderStatus: 1, amount }}
              isOpenInvoice={isOpenInvoice}
              invoiceStatus={INVOICE_STATUS.UN_INVOICED}
              worksheetId={worksheetId}
              landPageOpen={request['notDialog']}
            />
          )}

          {status === FILL_STATUS.COMPLETED &&
            request.statusExtra !== 'no' &&
            (canSubmitByLimit || canViewHistory) && (
              <Tip2
                style={{ color: 'var(--color-primary-text)', margin: 'var(--space-6) 0', fontWeight: 600 }}
                className="flexRow justifyContentCenter alignItemsCenter"
              >
                {canViewHistory && (
                  <Suspense fallback={null}>
                    <FilledRecord
                      isFillPage={false}
                      publicWorksheetInfo={publicWorksheetInfo}
                      formData={formData}
                      rules={rules}
                      status={status}
                    />
                  </Suspense>
                )}
                {canSubmitByLimit && (
                  <span className="Hand" onClick={onRefill}>
                    {_l('再填写一份')}
                  </span>
                )}
              </Tip2>
            )}
          <div style={{ minHeight: !receipt ? '224px' : '200px' }}>
            {afterSubmit.action === 1 && afterSubmit.content && status === FILL_STATUS.COMPLETED && (
              <React.Fragment>
                <Hr style={{ margin: 'var(--space-5) 0 var(--space-1)' }} />
                <Receipt className="receipt">
                  <RichText data={handleReceive()} className="" disabled={true} />
                </Receipt>
              </React.Fragment>
            )}
          </div>
        </div>
      )}
    </Con>
  );
}

NotFillStatus.propTypes = {
  status: PropTypes.number,
  publicWorksheetInfo: PropTypes.shape({}),
  onRefill: PropTypes.func,
};
