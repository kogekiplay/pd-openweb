import { Fragment, useEffect, useState } from 'react';
import _ from 'lodash';
import { Dialog, FunctionWrap, LoadDiv } from 'ming-ui';
import merchantInvoiceApi from 'src/api/merchantInvoice';
import userApi from 'src/api/user';
import { getMyPermissions, hasPermission } from 'src/components/checkPermission';
import { PERMISSION_ENUM } from 'src/pages/Admin/enum';
import { INVOICE_STATUS } from '../constant';
import InvoiceStatus from '../InvoiceStatus';
import Confirm from './Confirm';

type InvoiceConfirmProps = {
  isLandPage?: boolean | undefined;
  isTest?: boolean | undefined;
  onConfirmSuccess?: (() => void) | undefined;
  onCancel?: (() => void) | undefined;
  orderId?: string | undefined;
  projectId?: string | undefined;
  taxNo?: string | undefined;
  match?: { params?: { orderId?: string | undefined; projectId?: string | undefined } | undefined } | undefined;
};
type InvoiceProduct = { categoryName: string; productId: string };
type ProductOption = { text: string; value: string };

const InvoiceConfirm = (props: InvoiceConfirmProps) => {
  const { isLandPage = true, isTest, onConfirmSuccess = () => {} } = props;
  const [statusType, setStatusType] = useState('loading'); // statusType:  confirm | loading | status
  const [invoiceDetail, setInvoiceDetail] = useState({});
  const [productList, setProductList] = useState<ProductOption[]>([]);

  const orderId = props.orderId || props.match?.params?.orderId; //支付订单id
  const projectId = props.projectId || props.match?.params?.projectId;

  const myPermissions = isLandPage ? getMyPermissions(projectId!) : [];
  const hasInvoicePermission = hasPermission(myPermissions, PERMISSION_ENUM.INVOICE);

  useEffect(() => {
    isLandPage && !hasInvoicePermission ? setStatusType('status') : getInfo();
  }, []);

  const getInfo = async () => {
    if (isTest) {
      const accountInfo = md.global.Account.accountId ? await userApi.getAccountBaseInfo() : null;
      getProductList(props.taxNo, props.projectId, products => {
        setInvoiceDetail({
          invoiceOutputType: 2,
          invoiceType: 2,
          invoiceTitle: accountInfo!.fullname,
          email: accountInfo!.email,
          productId: products[0]?.value,
          price: 1,
        });
        setStatusType('confirm');
      });
      return;
    }

    const invoiceRes = await merchantInvoiceApi.getInvoice({ orderId });
    const { invoiceId, status, taxNo, projectId, defaultProduct } = invoiceRes || {};

    if (status === INVOICE_STATUS.UN_INVOICED && invoiceId) {
      getProductList(taxNo, projectId, products => {
        setInvoiceDetail({
          ...invoiceRes,
          productId: products.map(item => item.value).includes(defaultProduct) ? defaultProduct : undefined,
        });
        setStatusType('confirm');
      });
    } else {
      setInvoiceDetail(invoiceRes || {});
      setStatusType('status');
    }
  };

  const getProductList = (taxNo: string | undefined, projectId: string | undefined, cb: (products: ProductOption[]) => void = () => {}) => {
    merchantInvoiceApi.getInvoiceProducts({ taxNo, projectId }).then(res => {
      const list = _.uniqBy<InvoiceProduct>(res.products, 'categoryName').map(item => ({
        text: item.categoryName,
        value: item.productId,
      }));
      setProductList(list);
      cb(list);
    });
  };

  if (statusType === 'loading') {
    return isLandPage ? (
      <div className="w100 h100 flexRow alignItemsCenter justifyContentCenter">
        <LoadDiv />
      </div>
    ) : (
      <Dialog visible width={800} footer={null}>
        <div className="Height80 flexRow alignItemsCenter">
          <LoadDiv />
        </div>
      </Dialog>
    );
  }

  return (
    <Fragment>
      {statusType === 'confirm' && (
        <Confirm
          onCancel={props.onCancel!}
          taxNo={props.taxNo}
          projectId={projectId}
          isTest={isTest}
          isLandPage={isLandPage}
          invoiceDetail={invoiceDetail}
          productList={productList}
          onConfirmSuccess={
            isLandPage
              ? () => {
                  setStatusType('loading');
                  merchantInvoiceApi.getInvoice({ orderId }).then(res => {
                    setInvoiceDetail(res);
                    setStatusType('status');
                  });
                }
              : onConfirmSuccess
          }
        />
      )}

      {statusType === 'status' && (
        <InvoiceStatus
          fromType="confirm"
          onCancel={props.onCancel!}
          isLandPage={isLandPage}
          projectId={projectId}
          invoiceDetail={invoiceDetail}
          onChangeStatusType={setStatusType}
          noAuth={isLandPage && !hasInvoicePermission}
          onUpdateInvoice={res => setInvoiceDetail(res)}
        />
      )}
    </Fragment>
  );
};

export default InvoiceConfirm;

export const InvoiceConfirmDialog = (props: InvoiceConfirmProps) => FunctionWrap(InvoiceConfirm, { ...props });
