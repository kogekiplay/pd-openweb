import Trigger from '@rc-component/trigger';
import cx from 'classnames';
import _ from 'lodash';
import styled from 'styled-components';
import { Icon } from 'ming-ui';
import type { FormControl } from 'src/utils/controlTypes';

const DropWrap = styled.div`
  padding: 5px 0;
  border-radius: var(--radius-xs);
  width: 360px;
  z-index: 1000;
  background: var(--color-background-primary);
  box-shadow: var(--shadow-lg);
  .dropLi {
    line-height: 32px;
    padding: 0 var(--space-3);
    &:hover {
      background: var(--color-background-hover);
    }
    &.cur {
      background: var(--color-primary-20);
      .icon {
        color: var(--color-primary);
        display: inline-block;
        line-height: 32px;
      }
    }
  }
`;
const Wrap = styled.div`
  align-items: center;
  height: 32px;
  line-height: 32px;
  border-radius: var(--radius-xs);
  border: 1px solid var(--color-border-primary);
  line-height: 32px;
  padding: 0 0 0 var(--space-3);
  .iconBox {
    width: 24px;
    color: var(--color-text-tertiary);
    font-size: var(--font-md);
    position: relative;
    height: 100%;
    background: var(--color-background-primary);
    .dropIcon,
    .clearIcon {
      opacity: 0;
      display: block;
      position: absolute;
      left: 0;
      width: 100%;
      line-height: 32px;
      &.dropIcon {
        opacity: 1;
        z-index: 1;
      }
    }
    &:hover {
      &.dropIcon {
        opacity: 0;
        z-index: -1;
      }
      .clearIcon {
        z-index: 1;
        opacity: 1;
        &:hover {
          color: var(--color-text-secondary);
        }
      }
    }
  }
`;

export default function ScoreInput(props: { control?: FormControl | undefined; values?: string[] | undefined; onChange?: (values: string[]) => void }) {
  const { onChange = () => {}, control } = props;
  const list = new Array(parseInt(_.get(control, ['advancedSetting', 'max']) || '1', 10));

  return (
    <Trigger
      action={['click']}
      popup={
        <DropWrap className="dropList">
          {list.fill(1).map((_o, i) => {
            let num = i + 1;
            return (
              <div
                key={i}
                className={cx('flexRow dropLi Hand', { cur: (props.values || []).includes(num + '') })}
                onClick={() => {
                  if ((props.values || []).includes(num + '')) {
                    onChange((props.values || []).filter(o => o !== num + ''));
                  } else {
                    onChange((props.values || []).concat(num + ''));
                  }
                }}
              >
                <span className="flex">{_l('%0 级', parseInt(num as unknown as string, 10))}</span>
                {(props.values || []).includes(num + '') && <Icon icon="done" />}
              </div>
            );
          })}
        </DropWrap>
      }
      popupClassName={cx('dropdownTrigger scoreDrop')}
      popupAlign={{
        points: ['tl', 'bl'],
        overflow: {
          adjustX: true,
          adjustY: true,
        },
      }}
    >
      <Wrap className="inputBox flexRow Hand">
        <span className={cx('flex', { textDisabled: (props.values || []).length <= 0 })}>
          {(props.values || []).length <= 0 ? _l('请选择') : _l('选中%0个', props.values!.length)}
        </span>
        <div className="iconBox">
          <Icon icon="arrow-down-border" className="dropIcon TxtCenter textTertiary" />
          <Icon
            icon="cancel"
            className="Hand clearIcon TxtCenter"
            onClick={() => {
              onChange([]);
            }}
          />
        </div>
      </Wrap>
    </Trigger>
  );
}
