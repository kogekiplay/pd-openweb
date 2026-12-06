import type { ComponentType } from 'react';
import { LoadDiv } from 'ming-ui';
import retryableComponent from 'src/utils/retryableComponent';

export default function retryableFormWidget<P extends object>(load: () => Promise<{ default: ComponentType<P> }>) {
  return retryableComponent(load, { placeholder: () => <LoadDiv className="mTop10" /> });
}
