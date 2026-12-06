import { useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import Trigger from '@rc-component/trigger';
import PropTypes from 'prop-types';
import styled from 'styled-components';
import { Icon, Button, Checkbox, Dialog } from 'ming-ui';

const ChangeSheetLayout = styled.span`
  position: absolute;
  left: 12px;
  cursor: pointer;
  font-size: 15px;
  color: var(--color-primary);
  .icon {
    font-size: var(--font-lg);
    color: var(--color-text-tertiary);
    &:hover {
      color: var(--color-primary);
    }
  }
`;

const PopupCon = styled.div`
  width: 360px;
  border-radius: var(--radius-sm);
  padding: var(--space-5);
  box-shadow: var(--shadow-lg);
  background-color: var(--color-background-primary);
  .title {
    font-size: 15px;
    color: var(--color-text-title);
    font-weight: 500;
  }
  .description {
    font-size: var(--font-sm);
    color: var(--color-text-secondary);
    line-height: 1.8em;
    margin: 10px 0 26px;
  }
  .buttons {
    text-align: right;
    .Button {
      margin-left: var(--space-4);
    }
  }
`;

type LayoutAction = { closePopup: () => void; isApplyAll?: boolean | undefined };
type LayoutChangedIconProps = {
  className?: string;
  style?: CSSProperties;
  title?: ReactNode;
  description?: ReactNode;
  isSheetView?: boolean;
  onSave?: ((action: LayoutAction) => void) | undefined;
  onCancel?: ((action: LayoutAction) => void) | undefined;
  applyToAllChecked?: boolean;
};

export default function LayoutChangedIcon(props: LayoutChangedIconProps) {
  const {
    className,
    style,
    title,
    description,
    isSheetView,
    onSave = () => {},
    onCancel = () => {},
    applyToAllChecked,
  } = props;
  // 必须给初值 false：不给的话状态类型被推成 undefined，setX(true/false) 全是 TS2345。
  // 运行时等价——每个传 popupVisible 的站点都把 onPopupVisibleChange 接回了 state
  // （否则 undefined→false 会把 Trigger 从非受控切成受控、弹层再也打不开）。
  // rc-trigger 5 给回调补上准确类型之后才暴露出来。
  const [popupVisible, setPopupVisible] = useState(false);
  const cache = useRef({
    isApplyAll: applyToAllChecked,
  });

  function closePopup() {
    setPopupVisible(false);
  }

  return (
    <ChangeSheetLayout className={className} style={style}>
      {isSheetView ? (
        <Icon icon="save1" onClick={() => {
            Dialog.confirm({
              onlyClose: true,
              title: _l('你变更了表格样式，是否保存？'),
              description: (
                <div>
                  <div>
                    {description ||
                      _l('保存当前表格列的冻结、隐藏、汇总、样式（宽度、对齐、显示方式）配置。此配置对所有用户生效')}
                  </div>
                  <div className="flexCenter mTop20">
                    <Checkbox
                      className="InlineBlock textSecondary"
                      defaultChecked={applyToAllChecked}
                      text={_l('同时将列样式应用到其它所有表格视图')}
                      onClick={() => (cache.current.isApplyAll = !cache.current.isApplyAll)}
                      style={{
                        color: 'var(--color-text-primary)',
                        userSelect: 'none',
                        fontSize: '14px',
                      }}
                    />
                  </div>
                </div>
              ),
              okText: _l('保存'),
              onOk: () => {
                onSave({ closePopup, isApplyAll: cache.current.isApplyAll });
              },
              onCancel: onCancel.bind(null, { closePopup }),
            });
          }} />
      ) : (
        <Trigger
          popupVisible={popupVisible}
          onPopupVisibleChange={newvisible => {
            setPopupVisible(newvisible);
          }}
          popup={
            <PopupCon>
              <div className="title">{title || _l('你变更了表格样式，是否保存？')}</div>
              <div className="description">
                {description || _l('保存当前表格的列宽、列冻结、列隐藏配置，并应用给所有用户')}
              </div>
              <div className="buttons">
                <Button size="mdnormal" type="ghostgray" onClick={onCancel.bind(null, { closePopup })}>
                  {_l('取消')}
                </Button>
                <Button size="mdnormal" onClick={onSave.bind(null, { closePopup })}>
                  {_l('保存')}
                </Button>
              </div>
            </PopupCon>
          }
          action={['click']}
          popupAlign={{
            points: ['tl', 'bl'],
            offset: [-13, 8],
            overflow: { adjustX: true, adjustY: true },
          }}
        >
          <Icon icon="save1" />
        </Trigger>
      )}
    </ChangeSheetLayout>
  );
}

LayoutChangedIcon.propTypes = {
  title: PropTypes.string,
  description: PropTypes.string,
  className: PropTypes.string,
  style: PropTypes.shape({}),
  onSave: PropTypes.func,
  onCancel: PropTypes.func,
};
