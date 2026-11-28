import { Fragment, useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { Button, Checkbox, Dialog, RadioGroup } from 'ming-ui';
import './less/DeleteReconfirm.less';

const noop = () => {};

/** V 是确认项的值：一项时勾上才能删，多项时要选中其中一项 */
export interface DeleteReconfirmOptions<V> {
  style?: CSSProperties | undefined;
  /** 确认项那一块的样式 */
  bodyStyle?: CSSProperties | undefined;
  /** 不传就用默认的「取消 / 删除」底栏 */
  footer?: ReactNode;
  className?: string | undefined;
  title?: ReactNode;
  description?: ReactNode;
  data: { text: ReactNode; value: V }[];
  /** 放在默认底栏最左边的额外按钮 */
  expandBtn?: ReactNode;
  /** 删除按钮的文字，默认「删除」 */
  okText?: ReactNode;
  /** 参数是用户选中的那一项的 value */
  onOk?: ((value: V) => void) | undefined;
  onCancel?: (() => void) | undefined;
  /** 勾选框只画框，文字单独放在旁边（点文字不会勾上） */
  clickOmitText?: boolean | undefined;
}

interface DeleteReconfirmDialogProps<V> extends DeleteReconfirmOptions<V> {
  onClose: () => void;
}

export function DeleteReconfirmDialog<V>({
  style,
  bodyStyle = {},
  footer,
  className,
  description,
  title,
  data = [],
  expandBtn,
  okText,
  onOk = noop,
  onCancel = noop,
  clickOmitText = false,
  onClose,
}: DeleteReconfirmDialogProps<V>) {
  const [selectedValue, setSelectedValue] = useState<V | undefined>(undefined);
  const settledRef = useRef(false);

  const isSelectionValid = data.some(item => item.value === selectedValue);

  const settle = (action: 'ok' | 'cancel') => {
    if (settledRef.current) return;
    if (action === 'ok' && !isSelectionValid) return;

    // 前置一次性执行锁：在调用任何业务回调前先占位，避免重复点击或关闭链二次触发。
    settledRef.current = true;
    try {
      if (action === 'ok') {
        onOk(selectedValue as V);
      } else {
        onCancel();
      }
    } finally {
      onClose();
    }
  };

  const renderFooter = () => (
    <div className="deleteReconfirmFooter">
      {expandBtn}
      <Button type="link" onClick={() => settle('cancel')}>
        {_l('取消')}
      </Button>
      <Button
        type="danger"
        disabled={!isSelectionValid}
        className={`deleteReconfirmOkBtn${isSelectionValid ? '' : ' Button--disabled'}`}
        onClick={() => settle('ok')}
      >
        {okText || _l('删除')}
      </Button>
    </div>
  );

  return (
    <Dialog
      style={style}
      className={className}
      visible
      title={<span style={{ color: 'var(--color-error-text)' }}>{title}</span>}
      onCancel={() => settle('cancel')}
      description={description}
      footer={footer === undefined ? renderFooter() : footer}
    >
      <div style={bodyStyle}>
        {data.length > 1 ? (
          <RadioGroup
            needDefaultUpdate
            data={data}
            vertical
            checkedValue={selectedValue}
            radioItemClassName="deleteReconfirmRadioItem"
            onChange={(value: V | undefined) => setSelectedValue(value)}
          />
        ) : (
          <div>
            {data.map(({ text, value }, index) =>
              clickOmitText ? (
                <Fragment key={String(value ?? index)}>
                  <Checkbox
                    style={{ display: 'inline' }}
                    checked={selectedValue === value}
                    value={value}
                    text={null}
                    // 受控 Checkbox 的 onClick 传入的是点击前的 checked 值，因此点击后应取反。
                    onClick={(checked: boolean, val: V | undefined) => setSelectedValue(!checked ? val : undefined)}
                  />
                  <span>{text}</span>
                </Fragment>
              ) : (
                <Checkbox
                  key={String(value ?? index)}
                  checked={selectedValue === value}
                  value={value}
                  text={text}
                  onClick={(checked: boolean, val: V | undefined) => setSelectedValue(!checked ? val : undefined)}
                />
              ),
            )}
          </div>
        )}
      </div>
    </Dialog>
  );
}

export default <V,>(options: DeleteReconfirmOptions<V>) => {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  let unmounted = false;

  const unmountLayer = () => {
    if (unmounted) return;
    unmounted = true;
    setTimeout(() => {
      root.unmount();
      if (document.body.contains(container)) {
        document.body.removeChild(container);
      }
    }, 0);
  };

  root.render(<DeleteReconfirmDialog {...options} onClose={unmountLayer} />);
};
