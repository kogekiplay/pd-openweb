import { useRef, useState } from 'react';
import Trigger from '@rc-component/trigger';
import cx from 'classnames';
import _ from 'lodash';
import styled from 'styled-components';
import { Icon, Menu, MenuItem, TagTextarea } from 'ming-ui';
import { getIconByType } from 'src/pages/widgetConfig/util';
import type { FormControl } from 'src/utils/controlTypes';

const Wrapper = styled.div`
  display: flex;
  position: relative;
  .tagInputareaIuput {
    border-top-right-radius: 0 !important;
    border-bottom-right-radius: 0 !important;
    .cm-content {
      line-height: 22px;
    }
    .cm-placeholder {
      color: var(--color-text-disabled) !important;
      /* CM5 的 placeholder 是独立的绝对定位元素、要自己补左内边距；
       CM6 的 .cm-placeholder 在 .cm-line 里，已经继承了那 10px，删掉以免翻倍 */
    }
  }
  .controlTag {
    font-size: var(--font-xs);
    line-height: 16px;
    padding: 0 10px;
    border-radius: var(--radius-pill);
    background: var(--color-primary-transparent);
    color: var(--color-primary-text);
    border: 1px solid var(--color-primary-transparent);
    &.invalid {
      color: var(--color-error-text);
      background: var(--color-error-bg);
      border-color: var(--color-error);
    }
  }

  .referBtn {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 36px;
    height: 36px;
    border-radius: 0px var(--radius-sm) var(--radius-sm) 0px;
    border: 1px solid var(--color-border-tertiary);
    border-left: none;
    cursor: pointer;
    color: var(--color-text-tertiary);
    &:hover {
      color: var(--color-primary-text);
    }
  }

  .rc-trigger-popup {
    width: 100%;
    .ming.Menu {
      position: unset;
      width: 100%;
      max-height: 300px;
      overflow-y: auto;
    }
  }
`;

interface SelectWithReferProps {
  value?: string | undefined;
  onChange: (value: string) => void;
  controlList?: readonly FormControl[] | undefined;
}

export default function SelectWithRefer(props: SelectWithReferProps) {
  const { value, onChange, controlList = [] } = props;
  const [visible, setVisible] = useState(false);
  const tagTextareaRef = useRef<TagTextarea | null>(null);
  const popupContainerRef = useRef<HTMLDivElement | null>(null);

  return (
    <Wrapper ref={popupContainerRef}>
      <TagTextarea
        className="w100"
        placeholder={_l('请输入')}
        maxHeight={140}
        ref={tagTextareaRef}
        renderTag={id => {
          const controlName = (_.find(controlList, item => item.controlId === id) || {}).controlName;
          return <div className={cx('controlTag', { invalid: !controlName })}>{controlName || _l('字段已删除')}</div>;
        }}
        defaultValue={value}
        onChange={(err, value) => !err && onChange(value)}
      />

      <Trigger
        action={['click']}
        popupVisible={visible}
        onPopupVisibleChange={visible => setVisible(visible)}
        popupAlign={{ points: ['tr', 'br'], offset: [0, 5], overflow: { adjustX: true, adjustY: true } }}
        getPopupContainer={() => popupContainerRef.current ?? document.body}
        popup={
          <Menu>
            {controlList.map(control => (
              <MenuItem
                key={control.controlId}
                onClick={() => {
                  if (control.controlId) tagTextareaRef.current?.insertColumnTag(control.controlId);
                }}
              >
                <Icon icon={getIconByType(control.type)} className="Font16" />
                <span className="overflow_ellipsis flex mLeft12">{control.controlName}</span>
              </MenuItem>
            ))}
          </Menu>
        }
      >
        <div className="referBtn">
          <Icon icon="workflow_other" className="Font20" />
        </div>
      </Trigger>
    </Wrapper>
  );
}
