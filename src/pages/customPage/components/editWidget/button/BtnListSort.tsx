import type { SortableDragHandle, SortableRenderItemOptions } from 'ming-ui/components/SortableList';
import type { AppWidgetButton } from 'src/pages/customPage/redux/types';
import { Fragment, useState } from 'react';
import { Modal } from 'antd';
import styled from 'styled-components';
import { Button, Icon, SortableList } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';

const SortableBtnIconWrap = styled.div`
  display: flex;
  font-size: var(--font-md);
  align-items: center;
  line-height: 32px;
  cursor: pointer;
`;
const SortableBtnListWrap = styled.ul`
  background-color: var(--color-background-primary);
  padding: 6px var(--space-6);
  min-height: 205px;
  max-height: 560px;
  overflow: auto;
  li {
    display: flex;
    align-items: center;
    min-width: 180px;
    line-height: 36px;

    cursor: pointer;
    background-color: var(--color-background-primary);
    color: var(--color-text-title);
    .btnIcon {
      margin: 0 7px;
    }
    transition: padding 0.25s;
    // &:hover {
    //   padding-left: 12px;
    //   background-color: var(--color-background-hover);
    // }
  }
`;
const ModalContentWrap = styled.div`
  display: flex;
  flex-direction: column;

  button {
    margin-top: 26px;
    margin-right: var(--space-6);
    align-self: flex-end;
  }
`;

type CustomPageButton = AppWidgetButton & { color?: string; icon?: string; name?: string };
type SortableButtonProps = SortableRenderItemOptions<CustomPageButton> & { DragHandle: SortableDragHandle };

const renderSortableBtn = ({ item, DragHandle }: SortableButtonProps) => (
  <li className="overflow_ellipsis">
    <DragHandle>
      <Icon icon="drag" className="textDisabled Font18" />
    </DragHandle>
    <Icon icon={item.icon || 'custom_actions'} style={{ color: item.color }} className="btnIcon Font16" />
    <span>{item.name}</span>
  </li>
);

export default function BtnListSort<T extends CustomPageButton>({ buttonList, onSortEnd }: {
  buttonList: T[] | undefined;
  onSortEnd: (items: T[]) => void;
}) {
  const [visible, setVisible] = useState(false);
  return (
    (<Fragment>
      <Tooltip title={_l('按钮排序')}>
        <SortableBtnIconWrap className="mLeft10" onClick={() => setVisible(true)}>
          <Icon className="Font24 textTertiary hoverColorPrimary" icon="import_export" />
        </SortableBtnIconWrap>
      </Tooltip>
      <Modal
        title={_l('自定义按钮排序')}
        styles={{ mask: { zIndex: 1051 } }}
        width={400}
        centered
        closable={false}
        wrapClassName="customPageBtnSortModalWrap"
        open={visible}
        onCancel={() => setVisible(false)}
        footer={null}
      >
        <ModalContentWrap>
          <SortableBtnListWrap>
            <SortableList
              useDragHandle
              items={buttonList!}
              itemKey="id"
              renderItem={options => renderSortableBtn({ ...options } as SortableButtonProps)}
              onSortEnd={newItems => onSortEnd(newItems)}
            />
          </SortableBtnListWrap>
          <Button onClick={() => setVisible(false)}>{_l('完成')}</Button>
        </ModalContentWrap>
      </Modal>
    </Fragment>)
  );
}
