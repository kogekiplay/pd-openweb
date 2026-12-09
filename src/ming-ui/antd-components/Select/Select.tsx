import React, { forwardRef, Fragment, useRef, useState } from 'react';
import { Divider, Input, Select as AntdSelect } from 'antd';
import type { InputRef, SelectProps as AntdSelectProps } from 'antd';
import cx from 'classnames';
import Icon from '../../components/Icon';
import './index.less';

const DEFAULT_ITEM_STYLE = { userSelect: 'text' } as const;
const DEFAULT_SINGLE_CONTENT_STYLE = { userSelect: 'text', WebkitUserSelect: 'text' } as const;
const DEFAULT_MULTIPLE_TAG_STYLE = { userSelect: 'text', WebkitUserSelect: 'text' } as const;

export const COPYABLE_ITEM_CONTENT_CLASS_NAME = 'ant-select-copyable-item-content';
export const COPYABLE_ITEM_ACTION_CLASS_NAME = 'ant-select-copyable-item-action';
export const COPYABLE_SINGLE_CONTENT_CLASS_NAME = 'ant-select-copyable-single-content';
export const COPYABLE_SINGLE_INPUT_CLASS_NAME = 'ant-select-copyable-single-input';
export const COPYABLE_SINGLE_LABEL_CLASS_NAME = 'ant-select-copyable-single-label';

type SemanticValue<T> = T | ((info: unknown) => T) | undefined;

function transformSemanticConfig<T>(config: SemanticValue<T>, transform: (current: T | undefined) => T): SemanticValue<T> {
  if (typeof config === 'function') {
    const fn = config as (info: unknown) => T;
    return (info: unknown) => transform(fn(info));
  }
  return transform(config);
}

export interface SelectProps<ValueType = unknown, OptionType extends { label?: React.ReactNode; value?: string | number | null } = { label?: React.ReactNode; value?: string | number | null }>
  extends AntdSelectProps<ValueType, OptionType> {
  hideRemoveIconOnBlur?: boolean | undefined;
  copyable?: boolean | undefined;
  showPopupSearch?: boolean | undefined;
  onMouseDownCapture?: React.MouseEventHandler<HTMLElement> | undefined;
}

export const mergePopupStyles = (
  styles: AntdSelectProps['styles'],
  popupRootStyle?: React.CSSProperties | undefined,
  rootStyle?: React.CSSProperties | undefined,
  contentStyle?: React.CSSProperties | undefined,
): AntdSelectProps['styles'] => {
  const mergeStyles = (currentStyles: Record<string, any> | undefined) => {
    const nextStyles = currentStyles || {};
    const nextPopup = nextStyles['popup'] as Record<string, any> | undefined;
    const mergedPopup =
      nextPopup || popupRootStyle
        ? {
            ...nextPopup,
            ...(nextPopup?.['listItem'] ? { listItem: { ...nextPopup['listItem'] } } : {}),
            ...(nextPopup?.['root'] || popupRootStyle
              ? {
                  root: {
                    ...nextPopup?.['root'],
                    ...popupRootStyle,
                  },
                }
              : {}),
          }
        : undefined;

    return {
      ...nextStyles,
      ...(rootStyle || nextStyles['root']
        ? {
            root: {
              ...rootStyle,
              ...nextStyles['root'],
            },
          }
        : {}),
      item: {
        ...DEFAULT_ITEM_STYLE,
        ...nextStyles['item'],
      },
      ...(contentStyle || nextStyles['content']
        ? {
            content: {
              ...contentStyle,
              ...nextStyles['content'],
            },
          }
        : {}),
      ...(mergedPopup ? { popup: mergedPopup } : {}),
    };
  };

  return transformSemanticConfig(styles as SemanticValue<Record<string, any>>, mergeStyles) as AntdSelectProps['styles'];
};

export const mergeSelectClassNames = (
  classNames: AntdSelectProps['classNames'],
  isCopyableSingle: boolean,
): AntdSelectProps['classNames'] =>
  transformSemanticConfig(classNames as SemanticValue<Record<string, any>>, currentClassNames => ({
    ...currentClassNames,
    ...(isCopyableSingle
      ? {
          content: cx(currentClassNames?.['content'], COPYABLE_SINGLE_CONTENT_CLASS_NAME),
          input: cx(currentClassNames?.['input'], COPYABLE_SINGLE_INPUT_CLASS_NAME),
        }
      : {}),
    itemContent: cx(currentClassNames?.['itemContent'], COPYABLE_ITEM_CONTENT_CLASS_NAME),
  })) as AntdSelectProps['classNames'];

const getSelectionFromEvent = (event: { currentTarget?: { ownerDocument?: Document | null } | null }): Selection | null =>
  event.currentTarget?.ownerDocument?.getSelection?.() ?? null;

export const stopCopyableItemMouseDownPropagation = (event: React.MouseEvent<HTMLElement>): void => {
  const target = event.target as HTMLElement | null;
  const isCopyableItemAction = target?.closest?.(`.${COPYABLE_ITEM_ACTION_CLASS_NAME}`);

  if (event.button === 0 && !isCopyableItemAction && target?.closest?.(`.${COPYABLE_ITEM_CONTENT_CLASS_NAME}`)) {
    event.stopPropagation();
  }
};

export const stopCopyableSingleLabelMouseDownPropagation = (event: React.MouseEvent<HTMLElement>): void => {
  if (event.button === 0) {
    event.stopPropagation();
  }
};

export const stopCopyableSingleLabelClickPropagation = (event: React.MouseEvent<HTMLElement>): void => {
  if (getSelectionFromEvent(event)?.isCollapsed === false) {
    event.stopPropagation();
  }
};

export const replayCopyableSingleLabelMouseDown = (event: React.MouseEvent<HTMLElement>): void => {
  if (getSelectionFromEvent(event)?.isCollapsed === false) {
    return;
  }

  const content = event.currentTarget.closest(`.${COPYABLE_SINGLE_CONTENT_CLASS_NAME}`);
  const MouseEventConstructor = event.currentTarget.ownerDocument?.defaultView?.MouseEvent;

  if (content && MouseEventConstructor) {
    content.dispatchEvent(new MouseEventConstructor('mousedown', { bubbles: true, cancelable: true }));
  }
};

export const stopCopyableMultipleTagClickPropagation = (event: React.MouseEvent<HTMLElement>): void => {
  if (getSelectionFromEvent(event)?.isCollapsed === false) {
    event.stopPropagation();
  }
};

export const replayCopyableMultipleTagMouseDown = (event: React.MouseEvent<HTMLElement>): void => {
  if (getSelectionFromEvent(event)?.isCollapsed === false) {
    return;
  }

  const content = event.currentTarget.closest(`.${COPYABLE_ITEM_CONTENT_CLASS_NAME}`);
  const selector = content?.parentElement;
  const MouseEventConstructor = event.currentTarget.ownerDocument?.defaultView?.MouseEvent;

  if (selector && MouseEventConstructor) {
    selector.dispatchEvent(new MouseEventConstructor('mousedown', { bubbles: true, cancelable: true }));
  }
};

const getLabelTitle = (labelInfo: unknown, label: React.ReactNode): string | undefined => {
  const title =
    labelInfo && typeof labelInfo === 'object' && 'title' in labelInfo
      ? (labelInfo as { title?: unknown }).title
      : undefined;
  if (typeof title === 'string' || typeof title === 'number') {
    return String(title);
  }

  return typeof label === 'string' || typeof label === 'number' ? String(label) : undefined;
};

export const getCopyableSingleLabelRender = (
  labelRender: AntdSelectProps['labelRender'],
): NonNullable<AntdSelectProps['labelRender']> =>
  labelInfo => {
    const label = (labelRender ? labelRender(labelInfo) : labelInfo.label) ?? labelInfo.value;

    return (
      <div
        className={COPYABLE_SINGLE_LABEL_CLASS_NAME}
        title={getLabelTitle(labelInfo, label)}
        onMouseDownCapture={stopCopyableSingleLabelMouseDownPropagation}
        onClickCapture={stopCopyableSingleLabelClickPropagation}
        onClick={replayCopyableSingleLabelMouseDown}
      >
        {label}
      </div>
    );
  };

export const getCopyableMultipleTagRender = (
  tagRender: AntdSelectProps['tagRender'],
): AntdSelectProps['tagRender'] => {
  if (!tagRender) return tagRender;

  return tagInfo => {
    const tag = tagRender(tagInfo);

    if (!React.isValidElement(tag)) return tag;

    const markCloseAction = (child: React.ReactNode): React.ReactNode => {
      if (Array.isArray(child)) return child.map(markCloseAction);
      if (!React.isValidElement(child)) return child;

      const childProps = child.props as Record<string, unknown>;
      if (tagInfo.onClose && childProps['onClick'] === tagInfo.onClose) {
        return React.cloneElement(child as React.ReactElement<Record<string, unknown>>, {
          className: cx(childProps['className'] as string | undefined, COPYABLE_ITEM_ACTION_CLASS_NAME),
        });
      }

      if (childProps['children']) {
        return React.cloneElement(child as React.ReactElement<Record<string, unknown>>, {
          children: markCloseAction(childProps['children'] as React.ReactNode),
        });
      }

      return child;
    };

    const tagProps = tag.props as Record<string, unknown>;
    const existingOnClickCapture = tagProps['onClickCapture'] as ((e: React.MouseEvent<HTMLElement>) => void) | undefined;
    const existingOnClick = tagProps['onClick'] as ((e: React.MouseEvent<HTMLElement>) => void) | undefined;

    return React.cloneElement(tag as React.ReactElement<Record<string, unknown>>, {
      className: cx(tagProps['className'] as string | undefined, COPYABLE_ITEM_CONTENT_CLASS_NAME),
      style: {
        ...DEFAULT_MULTIPLE_TAG_STYLE,
        ...(tagProps['style'] as React.CSSProperties | undefined),
      },
      onClickCapture: (event: React.MouseEvent<HTMLElement>) => {
        existingOnClickCapture?.(event);
        stopCopyableMultipleTagClickPropagation(event);
      },
      onClick: (event: React.MouseEvent<HTMLElement>) => {
        replayCopyableMultipleTagMouseDown(event);
        existingOnClick?.(event);
      },
      children: markCloseAction(tagProps['children'] as React.ReactNode),
    });
  };
};

export function getSelectProps(props: SelectProps<any, any>) {
  const {
    className,
    classNames,
    styles,
    hideRemoveIconOnBlur = false,
    copyable = false,
    mode,
    labelRender,
    tagRender,
    onMouseDownCapture,
    showPopupSearch: _showPopupSearch,
    ...restProps
  } = props;
  const isMultiple = mode === 'multiple' || mode === 'tags';
  const isSingle = !mode;
  const isCopyableSingle = isSingle && copyable;
  const isCopyableMultiple = isMultiple && copyable;

  const mergedClassName =
    cx(className, {
      'ant-select-hide-remove-icon-on-blur': isMultiple && hideRemoveIconOnBlur,
    }) || undefined;

  const mergedProps: Record<string, unknown> = { ...restProps };
  if (mergedClassName) mergedProps['className'] = mergedClassName;
  if (mode !== undefined) mergedProps['mode'] = mode;

  if (isCopyableSingle) {
    mergedProps['labelRender'] = getCopyableSingleLabelRender(labelRender);
  } else if (labelRender !== undefined) {
    mergedProps['labelRender'] = labelRender;
  }

  if (isCopyableMultiple) {
    mergedProps['tagRender'] = getCopyableMultipleTagRender(tagRender);
  } else if (tagRender !== undefined) {
    mergedProps['tagRender'] = tagRender;
  }

  if (copyable) {
    mergedProps['classNames'] = mergeSelectClassNames(classNames, isCopyableSingle);
    mergedProps['styles'] = mergePopupStyles(
      styles,
      undefined,
      undefined,
      isCopyableSingle ? DEFAULT_SINGLE_CONTENT_STYLE : undefined,
    );
    mergedProps['onMouseDownCapture'] = (event: React.MouseEvent<HTMLElement>) => {
      stopCopyableItemMouseDownPropagation(event);

      const target = event.target as HTMLElement | null;
      if (!isCopyableSingle || !target?.closest?.(`.${COPYABLE_SINGLE_LABEL_CLASS_NAME}`)) {
        onMouseDownCapture?.(event);
      }
    };
  } else {
    if (classNames !== undefined) mergedProps['classNames'] = classNames;
    if (styles !== undefined) mergedProps['styles'] = styles;
    if (onMouseDownCapture !== undefined) mergedProps['onMouseDownCapture'] = onMouseDownCapture;
  }

  return mergedProps as AntdSelectProps<any, any>;
}

const SelectInner = forwardRef<React.ComponentRef<typeof AntdSelect>, SelectProps<any, any>>((props, ref) => {
  const {
    showPopupSearch,
    popupRender,
    searchValue,
    showSearch,
    onSearch,
    filterOption,
    optionFilterProp,
    onOpenChange,
    ...restProps
  } = props;
  const [innerSearchValue, setInnerSearchValue] = useState('');
  const popupSearchInputRef = useRef<InputRef>(null);
  const mergedSearchValue = searchValue === undefined ? innerSearchValue : searchValue;

  const handlePopupSearch = (value: string) => {
    if (searchValue === undefined) {
      setInnerSearchValue(value);
    }
    onSearch?.(value);
  };

  const handleOpenChange = (open: boolean) => {
    if (open) {
      requestAnimationFrame(() => popupSearchInputRef.current?.focus());
    } else if (showPopupSearch) {
      handlePopupSearch('');
    }
    onOpenChange?.(open);
  };

  const renderPopup = (menu: React.ReactElement) => {
    const popup = popupRender ? popupRender(menu) : menu;
    if (!showPopupSearch) return popup;

    return (
      <Fragment>
        <Input
          ref={popupSearchInputRef}
          variant="borderless"
          placeholder={_l('搜索')}
          prefix={<Icon icon="search" className="Font16 textTertiary" />}
          value={mergedSearchValue}
          onChange={event => handlePopupSearch(event.target.value)}
          onKeyDown={event => event.stopPropagation()}
        />
        <Divider style={{ margin: '4px 0' }} />
        {popup}
      </Fragment>
    );
  };

  const selectProps = getSelectProps(restProps);
  const isMultiple = restProps.mode === 'multiple' || restProps.mode === 'tags';
  const hasFlatSearchProps =
    searchValue !== undefined ||
    onSearch !== undefined ||
    filterOption !== undefined ||
    optionFilterProp !== undefined;
  const shouldMergeShowSearch =
    !showPopupSearch && hasFlatSearchProps && (Boolean(showSearch) || (isMultiple && showSearch !== false));

  const searchForwardProps: Partial<AntdSelectProps<any, any>> = showPopupSearch
    ? {
        searchValue: mergedSearchValue,
        showSearch: showSearch ?? false,
        ...(filterOption !== undefined ? { filterOption } : {}),
        ...(optionFilterProp !== undefined ? { optionFilterProp } : {}),
        popupRender: renderPopup,
        onOpenChange: handleOpenChange,
      }
    : {
        ...(shouldMergeShowSearch
          ? {
              showSearch: {
                ...(searchValue !== undefined ? { searchValue } : {}),
                ...(onSearch !== undefined ? { onSearch } : {}),
                ...(filterOption !== undefined ? { filterOption } : {}),
                ...(optionFilterProp !== undefined ? { optionFilterProp } : {}),
                ...(typeof showSearch === 'object' && showSearch !== null ? showSearch : {}),
              },
            }
          : {
              ...(showSearch !== undefined ? { showSearch } : {}),
              ...(searchValue !== undefined ? { searchValue } : {}),
              ...(onSearch !== undefined ? { onSearch } : {}),
              ...(filterOption !== undefined ? { filterOption } : {}),
              ...(optionFilterProp !== undefined ? { optionFilterProp } : {}),
            }),
        ...(popupRender !== undefined ? { popupRender } : {}),
        ...(onOpenChange !== undefined ? { onOpenChange } : {}),
      };

  return <AntdSelect ref={ref} {...selectProps} {...searchForwardProps} />;
});

SelectInner.displayName = 'Select';

const Select = Object.assign(SelectInner, {
  Option: AntdSelect.Option,
  OptGroup: AntdSelect.OptGroup,
  SECRET_COMBOBOX_MODE_DO_NOT_USE: AntdSelect.SECRET_COMBOBOX_MODE_DO_NOT_USE,
});

export default Select;
