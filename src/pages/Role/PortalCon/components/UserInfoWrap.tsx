import type { MouseEventHandler, ReactNode } from 'react';
import type { FormControl } from 'src/utils/controlTypes';
import { useRef, useState } from 'react';
import { Drawer } from 'antd';
import cx from 'classnames';
import styled from 'styled-components';
import Icon from 'ming-ui/components/Icon';
import CustomFields from 'src/components/Form';
import type { PortalFormRef, PortalUserField } from './UserInfoDialog';

const Wrap = styled.div(
  ({ width }) => `
  .disable {
    opacity: 0.5;
    cursor: not-allowed !important;
  }
  position: fixed;
  top: 0;
  bottom: 0;
  right: 0;
  z-index: 100;
  box-shadow: var(--shadow-xl);
  display: flex;
  flex-flow: column nowrap;
  width: ${width || '580px'};
  background: var(--color-background-primary);
  .headerWrap {
    padding: var(--space-6);
    font-size: 17px;
    font-weight: 600;
    color: var(--color-text-title);
  }
  .footerWrap {
    padding: 18px 22px;
    .btn {
      padding: 0 var(--space-8);
      line-height: 36px;
      border-radius: var(--radius-sm);
      box-sizing: border-box;
      &.saveBtn {
        color: var(--color-white);
        background: var(--color-primary-solid);
        &:hover {
          background: var(--color-primary);
        }
      }
      &.cancelBtn {
        color: var(--color-text-tertiary);
        border: 1px solid var(--color-border-primary);
        &:hover {
          color: var(--color-primary-text);
          border: 1px solid var(--color-primary);
        }
      }
    }
    .del {
      line-height: 36px;
      color: var(--color-text-secondary);
      &:hover {
        color: var(--color-error-text);
      }
    }
  }
`,
);
const UserInfoDialogWrap = styled.div`
  width: 100%;
  overflow-y: auto;
  overflow-x: hidden;
  .customFieldsContainer {
    width: 100%;
    padding: 0 14px var(--space-6) 14px;
    flex: 1;
    margin: 0;
  }
  .recordsCon {
    > div {
      margin-bottom: 10px;
    }
  }
`;

type Props = {
  setShow: (show: boolean) => void;
  title?: ReactNode;
  onDel?: (() => void) | undefined;
  currentData: PortalUserField[];
  renderCancel?: ((data: PortalUserField[]) => ReactNode) | undefined;
  okText?: ReactNode;
  isPage?: boolean | undefined;
  disable?: boolean | undefined;
  width?: number | string | undefined;
  showClose?: boolean | undefined;
  show?: boolean | undefined;
  appId?: string | undefined;
  onOk: (data: FormControl[], ids: string[]) => void;
};

export default function UserInfoWrap(props: Props) {
  const { setShow, title, onDel, currentData, renderCancel, okText, isPage, disable, width, showClose, show, appId } =
    props;
  const customwidget = useRef<PortalFormRef | null>(null);
  const [ids, setIds] = useState<string[]>([]);

  const renderCon = () => {
    return (
      <Wrap className="flexColumn" width={width}>
        <div className="headerWrap flexRow">
          <span className="flex">{title || _l('修改用户信息')}</span>
          {showClose && (
            <Icon className="textTertiary Font22 Hand hoverColorPrimary" icon="close" onClick={() => setShow(false)} />
          )}
        </div>
        <UserInfoDialogWrap className="flex userInfoCon">
          <CustomFields
            disableRules
            ref={customwidget}
            appId={appId}
            data={currentData
              .map(o => {
                return { ...o, size: 12 }; //全部按整行显示
              })
              .filter(o => !['avatar'].includes(o.alias!))}
            onChange={(_data: FormControl[], ids: string[]) => {
              setIds(ids);
            }}
          />
        </UserInfoDialogWrap>
        <div className="footerWrap flexRow">
          <div className="flex">
            <div
              className={cx('btn saveBtn Hand', { disable })}
              onClick={() => {
                if (disable) {
                  return;
                }

                const submitData = customwidget.current?.getSubmitData?.();
                if (!submitData || submitData.hasError) return;
                const { data } = submitData;

                if (data.find(o => o.type === 29 && safeParse(o.value, 'array').length > 5)) {
                  alert(_l('最多只能关联 5 条记录'), 3);
                  return;
                }

                props.onOk(data, ids);
                setShow(false);
              }}
            >
              {okText ? okText : _l('保存')}
            </div>
            {renderCancel ? (
              renderCancel(currentData)
            ) : (
              <div
                className={cx('btn cancelBtn Hand mLeft10', { disable })}
                onClick={() => {
                  if (disable) {
                    return;
                  }

                  setShow(false);
                }}
              >
                {_l('取消')}
              </div>
            )}
          </div>
          {onDel && (
            <span className={cx('del Hand', { disable })} onClick={(disable ? null : onDel) as MouseEventHandler<HTMLSpanElement> | undefined}>
              {_l('注销用户')}
            </span>
          )}
        </div>
      </Wrap>
    );
  };

  if (isPage) {
    return renderCon();
  }

  return (
    <Drawer
      size={640}
      onClose={() => setShow(false)}
      mask={true}
      placement="right"
      open={show}

      closable={false}
    >
      {renderCon()}
    </Drawer>
  );
}
