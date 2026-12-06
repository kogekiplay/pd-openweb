import type { FormControl } from 'src/utils/controlTypes';

import AttachmentOperate from './AttachmentOperate';
import EmbedOperate from './EmbedOperate';
import RelateOperate from './RelateOperate';
import RelateSearchOperate from './RelateSearchOperate';
import SignatureOperate from './SignatureOperate';
import SubListOperate from './SubListOperate';

// 高级设置
interface WidgetOperateProps {
  data: Omit<FormControl, 'enumDefault2'> & { enumDefault2?: number };
  onChange: (data: FormControl | { enumDefault2: number }) => void;
  [key: string]: unknown;
}

export default function WidgetOperate(props: WidgetOperateProps) {
  const { data } = props;
  const { type } = data;

  if (type === 14) {
    return <AttachmentOperate {...props} />;
  }

  if (type === 29) {
    return <RelateOperate {...props} />;
  }

  if (type === 34) {
    return <SubListOperate {...props} />;
  }

  if (type === 42) {
    return <SignatureOperate {...props} />;
  }

  if (type === 45) {
    return <EmbedOperate {...props} />;
  }

  if (type === 51) {
    return <RelateSearchOperate {...props} />;
  }

  return null;
}
