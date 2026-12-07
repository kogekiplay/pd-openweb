import { useEffect, useRef, useState } from 'react';
import { useKey } from 'react-use';
import cx from 'classnames';
import { includes } from 'lodash';
import type { HTMLMotionProps } from 'motion/react';
import type { CSSProperties, KeyboardEvent as ReactKeyboardEvent, MouseEvent, ReactNode } from 'react';
import PropTypes from 'prop-types';
import styled from 'styled-components';
import Tooltip from 'ming-ui/antd-components/Tooltip';
import { getLatestCreateTimestampOfWithSaveShortcut } from 'src/utils/common';
import retryableComponent from 'src/utils/retryableComponent';
import { SPRING_STIFF_300 } from 'src/utils/spring';

type AnimatedBarProps = Pick<HTMLMotionProps<'div'>, 'className' | 'style' | 'onClick' | 'transition'> & {
  children?: ReactNode;
  initial: { y: number };
  animate: { y: number };
};
const AnimatedBar = retryableComponent<AnimatedBarProps>(
  () => import('motion/react').then(({ motion }) => ({ default: motion.div })),
  {
    placeholder: ({ className, style, children, onClick, animate }) => (
      <div className={className} style={{ ...(style as CSSProperties), transform: `translateY(${animate.y}px)` }} onClick={onClick}>
        {children}
      </div>
    ),
  },
);

const ConBox = styled.div`
  position: absolute;
  top: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  z-index: 11;
`;

const Con = styled.div`
  height: 48px;
  border-radius: var(--radius-pill);
  color: var(--color-on-primary);
  line-height: 48px;
  padding: 0 10px 0 var(--space-6);
  z-index: 9;
  box-shadow: var(--shadow-sm);
  display: flex;
  flex-direction: row;
  align-items: center;
  min-width: 400px;
`;

const Loading = styled.i`
  height: 1em;
  color: inherit;
  opacity: 0.8;
  font-size: var(--font-2xl);
  margin-right: 10px;
  animation: rotate 2s linear infinite;
`;

const Button = styled.div`
  cursor: pointer;
  display: inline-block;
  height: 28px;
  line-height: 28px;
  padding: 0 18px;
  border-radius: var(--radius-pill);
  &:focus-visible {
    outline: none;
    box-shadow: 0 0 0 2px var(--color-primary-focus-outer);
  }
`;
const OkButton = styled(Button)`
  background-color: var(--color-text-inverse);
  color: var(--color-primary-solid);
  font-weight: 600;
  user-select: none;
  &:not(.disabled):hover {
  }
  &.disabled {
    color: var(--color-text-disabled);
    cursor: not-allowed;
  }
`;
const CancelButton = styled(Button)`
  color: inherit;
  font-weight: bold;
  &:hover {
    background-color: var(--color-background-overlay-light);
  }
`;

export default function EditingBar(props: {
  style?: CSSProperties | undefined;
  isBlack?: boolean | undefined;
  saveShortCut?: boolean | undefined;
  loading?: boolean | undefined;
  visible?: boolean | undefined;
  defaultTop?: number | undefined;
  visibleTop?: number | undefined;
  title?: import('react').ReactNode;
  okDisabled?: boolean | undefined;
  didMountTimestamp?: number | undefined;
  updateText?: import('react').ReactNode;
  cancelText?: import('react').ReactNode;
  onUpdate?: () => void;
  onCancel?: () => void;
  onOkMouseDown?: import('react').MouseEventHandler;
}) {
  const {
    style = {},
    isBlack = false,
    saveShortCut,
    loading,
    visible,
    defaultTop,
    visibleTop,
    title,
    okDisabled,
    didMountTimestamp,
    updateText = _l('保存'),
    cancelText = _l('取消'),
    onUpdate = () => {},
    onCancel = () => {},
    onOkMouseDown = () => {},
  } = props;
  const cache = useRef({ saveShortCut, okDisabled });
  const [animationStarted, setAnimationStarted] = useState(false);

  const handleSave = (e: KeyboardEvent) => {
    if (!cache.current.saveShortCut || !(window.isMacOs ? e.metaKey : e.ctrlKey)) return;
    if (window.richTextDialogIsActive) {
      e.stopPropagation();
      e.preventDefault();
      return;
    }

    const latestCreateTimestamp = getLatestCreateTimestampOfWithSaveShortcut();
    e.stopPropagation();
    e.preventDefault();
    if (latestCreateTimestamp !== didMountTimestamp) {
      return;
    }

    if (cache.current.okDisabled) return;
    if (includes(['input', 'textarea'], (document.activeElement?.tagName || '').toLowerCase())) {
      (document.activeElement as HTMLElement).blur();
      document.querySelector('.recordInfoForm')!.dispatchEvent(new MouseEvent('mousedown'));
    }

    onUpdate();
  };

  useKey('s', handleSave);
  useKey('S', handleSave);
  useEffect(() => {
    cache.current = { saveShortCut, okDisabled };
  }, [saveShortCut, okDisabled]);
  useEffect(() => {
    if (visible) setAnimationStarted(true);
  }, [visible]);
  const animate = visible || animationStarted;
  const position = visible ? visibleTop : defaultTop;
  return (
    <ConBox
      as={animate ? AnimatedBar : 'div'}
      {...(animate ? { initial: { y: defaultTop }, animate: { y: position }, transition: SPRING_STIFF_300 } : {})}
      style={{ overflow: visible ? undefined : 'hidden', ...style, ...(!animate && { transform: `translateY(${position}px)` }) }}
      onClick={(e: MouseEvent<HTMLDivElement>) => e.stopPropagation()}
      className="editingBar"
    >
      <Con
        style={{
          background: isBlack ? 'var(--color-background-inverse)' : 'var(--color-primary-solid)',
          color: isBlack ? 'var(--color-text-inverse)' : 'var(--color-on-primary)',
        }}
      >
        <span className="flex bold">{title}</span>
        {loading && <Loading className="icon icon-loading_button" />}
        {!loading && cancelText && (
          <CancelButton
            role="button"
            tabIndex={0}
            className="mLeft30  mRight10"
            onClick={onCancel}
            onKeyDown={(e: ReactKeyboardEvent<HTMLDivElement>) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onCancel();
              }
            }}
          >
            {cancelText}
          </CancelButton>
        )}
        {!loading && (
          <Tooltip
            title={saveShortCut && !okDisabled ? _l('保存') : ''}
            shortcut={saveShortCut && !okDisabled ? (window.isMacOs ? '⌘S' : 'Ctrl+S') : ''}
          >
            <OkButton
              role="button"
              tabIndex={okDisabled ? -1 : 0}
              className={cx({ disabled: okDisabled, textBlack: isBlack && !okDisabled })}
              onMouseDown={onOkMouseDown}
              onClick={okDisabled ? () => {} : onUpdate}
              onKeyDown={(e: ReactKeyboardEvent<HTMLDivElement>) => {
                if (!okDisabled && (e.key === 'Enter' || e.key === ' ')) {
                  e.preventDefault();
                  onUpdate();
                }
              }}
            >
              {updateText}
            </OkButton>
          </Tooltip>
        )}
      </Con>
    </ConBox>
  );
}

EditingBar.propTypes = {
  saveShortCut: PropTypes.bool,
  style: PropTypes.shape({}),
  visible: PropTypes.bool,
  okDisabled: PropTypes.bool,
  loading: PropTypes.bool,
  title: PropTypes.any,
  defaultTop: PropTypes.number,
  visibleTop: PropTypes.number,
  updateText: PropTypes.string,
  cancelText: PropTypes.string,
  onUpdate: PropTypes.func,
  onCancel: PropTypes.func,
  onOkMouseDown: PropTypes.func,
};
