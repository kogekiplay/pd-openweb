import { useEffect, useRef, useState } from 'react';
import Trigger from '@rc-component/trigger';
import type { ComponentRef, ReactNode } from 'react';
import type { FormControl } from 'src/utils/controlTypes';
import cx from 'classnames';
import _ from 'lodash';
import { Icon } from 'ming-ui';
import { DEFAULT_CONFIG, SYS, SYS_CONTROLS } from '../../../../config/widget';
import { DropdownOverlay } from '../../../../styled';
import { enumWidgetType } from '../../../../util';
import { DynamicBtn } from '../style';

export default function AddFields(props: {
  handleClick(item: FormControl): void;
  selectControls: FormControl[];
  text?: ReactNode;
  disabled?: boolean | undefined;
  showSys?: boolean | undefined;
  className?: string | undefined;
}) {
  const { handleClick, selectControls, text, disabled, showSys = false } = props;
  const filterControls = showSys
    ? selectControls
    : selectControls.filter(i => !_.includes(SYS_CONTROLS.concat(SYS), i.controlId));
  const [visible, setVisible] = useState(false);
  const [searchValue, setValue] = useState('');
  const triggerRef = useRef<ComponentRef<typeof Trigger>>(null);
  const $ref = useRef<HTMLDivElement>(null);

  const filterData = searchValue
    ? filterControls.filter(item => item.controlName!.includes(searchValue))
    : filterControls;

  const onItemClick = (item: FormControl) => {
    handleClick(item);
    // 列表变长后按钮会下移，下一帧重新对齐下拉位置
    requestAnimationFrame(() => {
      if ($ref.current) {
        $ref.current.scrollIntoView({ block: 'nearest', behavior: 'auto' });
      }

      requestAnimationFrame(() => {
        // 名字随 rc-trigger → @rc-component/trigger 改了：forcePopupAlign → forceAlign
        //（es/index.js:285）。原来的 ?.forcePopupAlign?.() 不报错，但恒为 no-op。
        triggerRef.current?.forceAlign?.();
      });
    });
  };

  useEffect(() => {
    if (disabled && visible) {
      setVisible(false);
    }
  }, [disabled]);

  return (
    <Trigger
      ref={triggerRef}
      popup={() => {
        return (
          <DropdownOverlay>
            <div className="searchWrap" onClick={e => e.stopPropagation()}>
              <Icon icon="search" className="Font16 textSecondary" />
              <input
                name="customActionAddFields"
                autoComplete="off"
                autoFocus
                value={searchValue}
                placeholder={_l('搜索')}
                onChange={e => {
                  setValue(e.target.value);
                }}
              />
            </div>

            <div className="dropdownContent">
              {filterData.length > 0 ? (
                filterData.map((i, index) => {
                  const enumType = enumWidgetType[i.type!] as keyof typeof DEFAULT_CONFIG;
                  const { icon } = DEFAULT_CONFIG[enumType];
                  return (
                    <div key={index} className="item overflow_ellipsis" onClick={() => onItemClick(i)}>
                      <Icon icon={icon} className="Font15" />
                      <span className="overflow_ellipsis" title={i.controlName}>
                        {i.controlName}
                      </span>
                    </div>
                  );
                })
              ) : (
                <div className="emptyText">{_l(searchValue ? '暂无搜索结果' : '无内容')}</div>
              )}
            </div>
          </DropdownOverlay>
        );
      }}
      popupVisible={visible}
      onPopupVisibleChange={visible => {
        if (disabled) return;
        setVisible(visible);
        if (!visible) {
          setValue('');
        }
      }}
      action={['click']}
      popupAlign={{
        points: ['tl', 'bl'],
        offset: [0, 5],
        overflow: { adjustX: true, adjustY: true },
      }}
      getPopupContainer={() => document.body}
      zIndex={1060}
    >
      <DynamicBtn className={cx(props.className, { disabled })} ref={$ref}>
        <Icon icon="add" className="Bold" />
        {text || _l('字段')}
      </DynamicBtn>
    </Trigger>
  );
}
