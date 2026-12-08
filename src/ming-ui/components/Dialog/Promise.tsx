import createRootWithAntdConfig from 'src/common/theme/createRootWithAntdConfig';
import ConfirmButton from './ConfirmButton';
import Dialog from './Dialog';
import type { ConfirmOptions } from './types';
import '../less/Dialog.less';

export default function promise(props: ConfirmOptions): Promise<void> {
  // 在Document中创建父节点
  const container = document.createElement('div');
  document.body.appendChild(container);

  // 记录状态
  let step: AsyncGenerator<void, void, unknown> | null = null;
  let confirm = false;

  // 封装Promise
  return new Promise<void>((resolve, reject) => {
    step = (async function* () {
      // 关闭弹框处理函数
      const handlerClose = (value: boolean) => {
        // 判断用户点击确定还是取消
        confirm = value;

        // 关闭弹框，执行后续步骤
        if (step?.next) void step.next();
      };

      // 底部
      const footer = (
        <div className="Dialog-footer-btns">
          {!props.removeCancelBtn && (
            <ConfirmButton
              action={props.onCancel}
              onClose={() => handlerClose(false)}
              type={props.cancelType || 'link'}
            >
              {props.cancelText || '取消'}
            </ConfirmButton>
          )}
          <ConfirmButton action={props.onOk} onClose={() => handlerClose(true)} type={props.buttonType || 'primary'}>
            {props.okText || '确认'}
          </ConfirmButton>
        </div>
      );

      // 显示弹框
      const dialog = (
        <Dialog
          {...props}
          visible
          overlayClosable={props.overlayClosable || false}
          description={props.description}
          footer={footer}
          onOk={() => handlerClose(true)}
          onCancel={() => handlerClose(false)}
          confirm={props.type || 'confirm'}
        />
      );
      const root = createRootWithAntdConfig(container);

      root.render(dialog);

      // 等待用户点击确定 / 取消
      yield;

      // 关闭弹框
      root.unmount();
      document.body.removeChild(container);

      // 判断用户点击确定还是取消
      if (confirm) resolve();
      else reject();
    })();

    // 展示弹框
    step.next();
  });
}
