import type { ComponentProps } from 'react';
import functionWrap from 'ming-ui/components/FunctionWrap';
import SaveDia from './index';

const saveTemplateConfirm = (props: ComponentProps<typeof SaveDia>) =>
  functionWrap(SaveDia, { ...props, visibleName: 'showSaveDia' });
export default saveTemplateConfirm;
