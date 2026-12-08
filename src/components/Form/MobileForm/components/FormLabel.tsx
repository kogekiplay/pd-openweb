import React, { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import cx from 'classnames';
import _ from 'lodash';
import styled from 'styled-components';
import { Icon } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import { controlState } from 'src/utils/control';
import RelationSearchCount from '../../components/RelationSearchCount';
import WidgetsDesc from '../../components/WidgetsDesc';
import { FORM_ERROR_TYPE, FORM_ERROR_TYPE_TEXT, FROM } from '../../core/config';
import { HAVE_VALUE_STYLE_WIDGET } from '../../core/enum';
import type { FormError } from '../../core/types';
import { renderCount } from '../../core/utils';
import { TITLE_SIZE_OPTIONS } from '../tools/config';
import { getTitleStyle, isSheetDisplay, normalizeLegacyNeutralTextColor } from '../tools/utils';

const ControlLabel = styled.div`
  ${({ displayRow, titlewidth_app = '100' }) => {
    if (displayRow) {
      return `width: ${titlewidth_app}px !important;`;
    }
    return undefined;
  }}
  ${({ hasContent, displayRow, titlewidth_pc }) => {
    if (displayRow && hasContent) {
      return titlewidth_pc === '0' ? 'width: auto !important;padding-right: 10px;' : 'padding-right: 10px;';
    }
    return undefined;
  }}
  ${({ displayRow }) => (displayRow ? 'padding-top: 6px !important;padding-bottom: 6px !important;' : '')}
  line-height: ${({ valuesize }) => {
    const valueHeight = valuesize !== '0' ? (parseInt(valuesize) - 1) * 2 + 40 : 36;
    return `${valueHeight - 12}px !important`;
  }}
  ${({ item, showTitle }) =>
    item.type === 34 && showTitle ? 'margin-bottom: 6px;margin-top:var(--space-5);' : 'min-height: 0px !important;'}
  ${({ withSearchInput, showTitle }) =>
    withSearchInput && showTitle ? 'margin-bottom: 6px;margin-top:10px;' : 'min-height: 0px !important;'}
  .controlLabelName {
    ${({ displayRow, align_app = '1', showTitle }) => {
      if (displayRow) {
        return align_app === '1' ? 'text-align: left!important;' : 'text-align: right!important;flex: 1;';
      } else {
        if (!showTitle) {
          return 'visibility: hidden;';
        }
      }
      return undefined;
    }}
    font-size: ${props => props.titleSize || '0.8em'}!important;
    color: ${props => props.titleColor || 'var(--color-text-title)'};
    ${props => props.titleStyle || ''};
  }
  .requiredBtnBox .customFormItemLoading {
    line-height: ${({ valuesize }) => {
      const valueHeight = valuesize !== '0' ? (parseInt(valuesize) - 1) * 2 + 40 : 36;
      return `${valueHeight - 12}px !important`;
    }};
  }
  .filledByAi {
    color: var(--color-mingo);
    font-size: var(--font-xl);
    margin-left: 3px;
  }
  .launchLinkIcon {
    position: relative;
    &::after {
      content: '';
      position: absolute;
      inset: -10px;
    }
  }
`;

const ErrorMessageWrap = styled.div`
  .delIcon {
    position: relative;
    &::after {
      content: '';
      position: absolute;
      inset: -11px;
    }
  }
`;

/** 错误气泡的 props。挂在控件旁边，用 targetRef 量出目标位置再 portal 出去。 */
interface FormErrorMessageProps {
  controlId?: string;
  /** 子表里当前出错的那一行/那一格 */
  currentErrorItem?: FormError;
  errorMessage?: string;
  /** true = 气泡画在控件内部，false = portal 到 body 上 */
  inBody?: boolean;
  targetRef: React.RefObject<HTMLElement | null>;
  /** 关掉错误气泡：(isShow, controlId) */
  updateErrorState?: (isShow: boolean, controlId?: string) => void;
}

function FormErrorMessage({
  controlId,
  currentErrorItem,
  errorMessage,
  inBody,
  targetRef,
  updateErrorState = () => {},
}: FormErrorMessageProps) {
  const [portalStyle, setPortalStyle] = useState<React.CSSProperties | null>(null);

  const updatePortalPosition = useCallback(() => {
    const target = targetRef.current;

    if (!target || typeof window === 'undefined') return;

    const rect = target.getBoundingClientRect();
    const viewportWidth = document.documentElement.clientWidth || window.innerWidth;

    setPortalStyle({
      position: 'fixed',
      top: rect.top - 5,
      left: rect.left,
      right: 'auto',
      bottom: 'auto',
      margin: 0,
      transform: 'translateY(-100%)',
      zIndex: 10000,
      maxWidth: Math.max(120, viewportWidth - rect.left - 24),
    });
  }, [targetRef]);

  useEffect(() => {
    if (!inBody || !errorMessage) return undefined;

    updatePortalPosition();

    const handleUpdatePosition = () => {
      window.requestAnimationFrame(updatePortalPosition);
    };

    window.addEventListener('resize', handleUpdatePosition);
    window.addEventListener('scroll', handleUpdatePosition, true);

    return () => {
      window.removeEventListener('resize', handleUpdatePosition);
      window.removeEventListener('scroll', handleUpdatePosition, true);
    };
  }, [errorMessage, inBody, updatePortalPosition]);

  if (!errorMessage) return null;

  const errorNode = (
    <ErrorMessageWrap
      className={cx('customFormErrorMessage', {
        isChildTable: currentErrorItem!.isChildTable,
        ignoreErrorMessage: currentErrorItem!.ignoreErrorMessage,
      })}
      style={inBody ? (portalStyle ?? undefined) : undefined}
    >
      <span>
        {errorMessage}
        <Icon icon="close" className="mLeft6 Bold delIcon" onClick={() => updateErrorState(false, controlId)} />
      </span>
      <i className="customFormErrorArrow" />
    </ErrorMessageWrap>
  );

  if (inBody && typeof document !== 'undefined') {
    return portalStyle ? createPortal(errorNode, document.body) : null;
  }

  return errorNode;
}

export default ({
  from,
  recordId,
  item,
  errorItems,
  uniqueErrorItems,
  loadingItems,
  widgetStyle = {},
  disabled,
  formDisabled,
  isFirstItem,
  updateErrorState = () => {},
}: {
  from?: any;
  recordId?: string | undefined;
  item?: any;
  errorItems?: any;
  uniqueErrorItems?: any;
  loadingItems?: any;
  widgetStyle?: any;
  disabled?: any;
  formDisabled?: any;
  isFirstItem?: any;
  updateErrorState?: any;
  worksheetId?: string | undefined;
  handleChange?: unknown;
}) => {
  const labelRef = useRef(null);
  const {
    hinttype = '0',
    valuesize = '0',
    titlesize = item.type === 34 ? '1' : '0',
    titlestyle = '0000',
    titlecolor: rawTitleColor,
    allowlink,
    hidetitle,
    required,
    showtype,
  } = item.advancedSetting || {};
  const titlecolor = normalizeLegacyNeutralTextColor(
    rawTitleColor,
    item.type === 34 ? 'var(--color-text-primary)' : 'var(--color-text-title)',
  );
  const titleSize = TITLE_SIZE_OPTIONS[titlesize];
  const titleStyle = getTitleStyle(titlestyle);
  const showTitle = _.includes([22, 10010], item.type) ? hidetitle !== '1' && item.controlName : hidetitle !== '1';
  const hintShowAsIcon =
    hinttype === '0'
      ? (recordId && from !== FROM.DRAFT) || item.isSubList || from === FROM.RECORDINFO
      : hinttype === '1';
  const hintShowAsText = hinttype === '0' ? !recordId : hinttype === '2';
  const showDesc = hintShowAsIcon && item.desc && !_.includes([22, 10010], item.type);
  const showOtherIcon = item.type === 45 && allowlink === '1' && item.enumDefault === 1;

  const currentErrorItem = _.find(errorItems.concat(uniqueErrorItems), obj => obj.controlId === item.controlId) || {};
  const errorText = currentErrorItem.errorText || '';
  const isEditable = (item.required && required === '1') || controlState(item, from).editable;
  const withSearchInput =
    [29, 51].includes(item.type) &&
    disabled &&
    formDisabled &&
    item.enumDefault === 2 &&
    (parseInt(showtype, 10) === 1 ||
      (_.includes([FROM.H5_ADD, FROM.H5_EDIT, FROM.RECORDINFO, FROM.DRAFT], from) && parseInt(showtype, 10) === 2));

  let showCount = _.get(item, 'advancedSetting.showcount') !== '1' && !_.get(item, 'advancedSetting.layercontrolid');
  let errorMessage = '';

  if (currentErrorItem.showError && isEditable) {
    if (currentErrorItem.errorType === FORM_ERROR_TYPE.UNIQUE) {
      errorMessage = currentErrorItem.errorMessage || (FORM_ERROR_TYPE_TEXT.UNIQUE as (item: unknown) => string)(item);
    } else {
      errorMessage = errorText || currentErrorItem.errorMessage;
    }
  }

  if (!showTitle) {
    return (
      <div ref={labelRef} className={cx({ 'customFormItemLabel mTop20': item.type === 34 })}>
        {!item.showTitle && item.required && !item.disabled && isEditable && (
          <span
            style={{
              margin: item.desc && !_.includes([FROM.H5_ADD], from) ? '0px 0px 0px -8px' : '0px 0px 0px -13px',
              top: item.desc && !_.includes([FROM.H5_ADD], from) ? '9px' : '15px',
              color: 'var(--color-error-text)',
              position: 'absolute',
            }}
          >
            *
          </span>
        )}

        {item.desc && !_.includes([FROM.H5_ADD], from) && (
          <Tooltip
            title={
              <span
                className="Block"
                style={{
                  maxWidth: 230,
                  maxHeight: 200,
                  overflowY: 'auto',
                  color: 'var(--color-white)',
                  whiteSpace: 'pre-wrap',
                }}
              >
                {item.desc}
              </span>
            }
            trigger={['click']}
            placement="topLeft"
            align={{ offset: [-12, 0] }}
          >
            <Icon icon="info_outline" className="pointer Font16 textTertiary mBottom10" />
          </Tooltip>
        )}

        {!item.showTitle && (
          <FormErrorMessage
            controlId={item.controlId}
            currentErrorItem={currentErrorItem}
            errorMessage={errorMessage}
            inBody={isFirstItem}
            targetRef={labelRef}
            updateErrorState={updateErrorState}
          />
        )}
      </div>
    );
  }

  return (
    <Fragment>
      <FormErrorMessage
        controlId={item.controlId}
        currentErrorItem={{ ...currentErrorItem, isChildTable: item.type === 34 }}
        errorMessage={errorMessage}
        inBody={isFirstItem}
        targetRef={labelRef}
        updateErrorState={updateErrorState}
      />
      <ControlLabel
        ref={labelRef}
        className="customFormItemLabel"
        disabled={disabled}
        item={item}
        showTitle={showTitle}
        {..._.omit(widgetStyle, 'title')}
        titleSize={titleSize}
        titleStyle={titleStyle}
        titleColor={titlecolor}
        valuesize={_.includes(HAVE_VALUE_STYLE_WIDGET, item.type) ? valuesize : '0'}
        hasContent={showDesc || showOtherIcon || showTitle}
        withSearchInput={withSearchInput}
      >
        {loadingItems[item.controlId] ? (
          <div className="requiredBtnBox">
            <Icon icon="loading_button" className="customFormItemLoading textTertiary" />
          </div>
        ) : (
          item.required &&
          !item.disabled &&
          !isSheetDisplay(item) &&
          !_.includes([51], item.type) &&
          isEditable && (
            <div className="requiredBtnBox">
              <div className="requiredBtn">*</div>
            </div>
          )
        )}

        {item.type !== 34 ? (
          <div title={item.controlName} className="controlLabelName WordBreak">
            {item.controlName}
            {showCount &&
              (item.type === 51 ? <RelationSearchCount control={item} recordId={recordId} /> : renderCount(item))}
          </div>
        ) : (
          <div title={item.controlName} className="controlLabelName flexRow">
            <div className="flex ellipsis">{item.controlName}</div>
            {showCount && renderCount(item)}
          </div>
        )}

        {hintShowAsIcon && <WidgetsDesc item={item} from={from} />}

        {item.type === 45 && allowlink === '1' && item.enumDefault === 1 && (
          <Tooltip title={_l('新页面打开')}>
            <Icon
              className="Hand Font16 mLeft3 textTertiary mTop3 launchLinkIcon"
              icon="launch"
              onClick={() => {
                if (/^https?:\/\/.+$/.test(item.value)) {
                  window.open(item.value);
                }
              }}
            />
          </Tooltip>
        )}
      </ControlLabel>

      {item.type === 34 && !item.isSubList && hintShowAsText && <WidgetsDesc item={item} from={from} />}
    </Fragment>
  );
};
