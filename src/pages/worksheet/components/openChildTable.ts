import type { ChildTableDialogProps } from './ChildTableDialog';

export function openChildTable(props: ChildTableDialogProps) {
  return import('./ChildTableDialog').then(
    dialog => dialog.openChildTable(props),
    () => {
      alert(_l('加载失败，请稍后重试'), 2);
    },
  );
}
