import { lazy, Suspense } from 'react';
import type { getRequest } from 'src/utils/common';

interface PaymentOptions {
  worksheetId?: string | undefined;
  rowId: string;
  paymentModule: 1;
  orderId?: string | undefined;
  payNow?: boolean | undefined;
  paySuccessReturnUrl?: string | undefined;
  isPaySuccessAddRecord?: boolean | undefined;
  notDialog?: ReturnType<typeof getRequest>[string] | undefined;
  onUpdateSuccess?: (update: { orderStatus: number; onCancel: () => void }) => void;
  payFinished?: (result: { onCancel: () => void; isSuccess: boolean; amount: number; orderId: string }) => void;
}

export function openPublicWorksheetPayment(options: PaymentOptions) {
  return import('../Admin/pay/PrePayorder').then(
    ({ handlePrePayOrder }) => handlePrePayOrder(options),
    () => {
      alert(_l('加载失败，请稍后重试'), 2);
    },
  );
}

interface InvoiceButtonProps {
  className: string;
  icon?: string;
  orderInfo: { orderId?: string | undefined; orderStatus?: number | undefined; amount?: number | undefined };
  isOpenInvoice?: boolean | undefined;
  invoiceStatus?: number | undefined;
  invoiceId?: string | undefined;
  worksheetId?: string | undefined;
  landPageOpen?: ReturnType<typeof getRequest>[string] | undefined;
}

const ApplyInvoiceBtn = lazy(() =>
  import('../invoice/ApplyInvoiceBtn').catch((error: unknown) => {
    console.error('Unable to load invoice button', error);
    return { default: () => null };
  }),
);

export function PublicInvoiceButton(props: InvoiceButtonProps) {
  const { isOpenInvoice, orderInfo } = props;
  if (!isOpenInvoice || (orderInfo.orderStatus !== 1 && orderInfo.orderStatus !== 5)) return null;

  return (
    <Suspense fallback={null}>
      <ApplyInvoiceBtn {...props} />
    </Suspense>
  );
}
