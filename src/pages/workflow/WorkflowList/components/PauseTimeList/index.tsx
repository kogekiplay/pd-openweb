import { useState } from 'react';
import Trigger from '@rc-component/trigger';
import styled from 'styled-components';

const PauseTimeListCon = styled.div`
  background: var(--color-background-primary);
  box-shadow: var(--shadow-lg);
  width: 240px;
  padding: 6px 0;
  .runDateItem {
    line-height: 32px;
    color: var(--color-text-title);
    padding: 0 var(--space-6);
    .pause {
      color: var(--color-error-text);
    }
    .recover {
      color: var(--color-success-text);
    }
    &:hover {
      .pause {
        color: var(--color-white);
      }
      .recover {
        color: var(--color-white);
      }
    }
  }
  .runDateItem:hover {
    background-color: var(--color-primary-solid);
    color: var(--color-on-primary);
  }
`;

const runDateList = [
  { value: 0, label: _l('直到手动恢复') },
  { value: 1, label: _l('暂停1小时') },
  { value: 2, label: _l('暂停2小时') },
  { value: 3, label: _l('暂停3小时') },
  { value: 4, label: _l('暂停4小时') },
  { value: 5, label: _l('暂停5小时') },
  { value: 6, label: _l('暂停6小时') },
];

export default function PauseTimeList<Item extends { waiting?: unknown }>(props: {
  item?: Item | undefined;
  changeOperation?: ((item: Item, value: number) => void) | undefined;
  clickRecover?: ((item: Item) => void) | undefined;
  getPopupContainer?: React.ComponentProps<typeof Trigger>['getPopupContainer'];
  children?: React.ReactNode;
}) {
  const { changeOperation = () => {}, clickRecover = () => {}, item = {} as Item } = props;
  const { waiting } = item;
  const [visible, setVisible] = useState(false);

  return (
    <Trigger
      getPopupContainer={props.getPopupContainer!}
      popupVisible={visible}
      onPopupVisibleChange={visible => {
        setVisible(visible);
      }}
      popup={() => (
        <PauseTimeListCon className="pauseTimeListCon">
          {runDateList.map(v => (
            <div
              className="runDateItem Font13 Hand"
              key={v.value}
              onClick={() => {
                setVisible(false);
                if (v.value === 0 && waiting) {
                  clickRecover(item);
                  return;
                }

                changeOperation(item, v.value);
              }}
            >
              {v.value === 0 ? (
                !waiting ? (
                  <span>
                    <span className="pause">{_l('暂停')}</span>
                    {` （${v.label}）`}
                  </span>
                ) : (
                  <span className="recover">{_l('恢复消费')}</span>
                )
              ) : !waiting ? (
                v.label
              ) : (
                _l('继续') + v.label
              )}
            </div>
          ))}
        </PauseTimeListCon>
      )}
      action={['click']}
      popupAlign={{
        points: ['tc', 'bc'],
        offset: [5, 5],
        overflow: { adjustX: true, adjustY: true },
      }}
    >
      <span onClick={() => setVisible(true)}>{props.children}</span>
    </Trigger>
  );
}
