import type { CSSProperties, MouseEvent, ReactNode } from 'react';
import { useMeasure } from 'react-use';
import cx from 'classnames';
import PropTypes from 'prop-types';
import styled from 'styled-components';
import CreateByMingoButton from 'src/components/Mingo/ChatBot/CreateByMingoButton';
import { MINGO_TASK_TYPE } from 'src/components/Mingo/ChatBot/enum';
import { emitter } from 'src/utils/common';

interface NoRecordsProps {
  style?: CSSProperties;
  sheetIsFiltered?: boolean;
  allowAdd?: boolean;
  showNewRecord?: () => void;
  text?: ReactNode;
  icon?: ReactNode;
  showGenDataFromMingo?: boolean;
}

const Con = styled.div`
  position: absolute;
  width: 100%;
  height: 100%;
  background: var(--color-background-primary);
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  padding: var(--space-4);
  box-sizing: border-box;

  .noRecordsInner {
    display: flex;
    flex-direction: column;
    align-items: center;
    max-width: 100%;
  }

  .noRecordsIllustration {
    width: 104px;
    height: 88px;
    margin-bottom: var(--space-3);
    display: block;
    flex-shrink: 0;
  }

  .noRecordsText {
    font-size: var(--font-lg);
    line-height: 1.5;
    color: var(--color-text-tertiary);
    text-align: center;
  }

  .noRecordsActions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    gap: var(--space-3);
    margin-top: var(--space-4);
  }

  .noRecordsCreateBtn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: var(--space-1);
    height: var(--control-lg);
    padding: 0 var(--space-4);
    border: 1px solid transparent;
    border-radius: var(--radius-sm);
    background: var(--color-primary-solid, var(--color-primary));
    color: var(--color-on-primary, var(--color-white));
    font-size: var(--font-md);
    font-weight: 500;
    line-height: 1;
    cursor: pointer;
    transition:
      background-color 0.16s ease,
      box-shadow 0.16s ease,
      transform 0.08s ease;

    &:hover {
      background: var(--color-primary-dark);
    }

    &:focus-visible {
      outline: none;
      box-shadow: 0 0 0 2px var(--color-primary-focus-outer);
    }

    &:active {
      transform: scale(0.98);
    }
  }

  .noRecordsCreateIcon {
    width: 14px;
    height: 14px;
    flex-shrink: 0;
  }

  .noRecordsMingoBtn {
    margin-top: 0;
  }
`;

function EmptyRecordsIllustration() {
  return (
    <svg className="noRecordsIllustration" viewBox="0 0 104 88" fill="none" aria-hidden="true">
      <rect
        x="12"
        y="12"
        width="76"
        height="62"
        rx="10"
        fill="var(--color-background-secondary)"
        stroke="var(--color-border-primary)"
        strokeWidth="1.5"
      />
      <path
        d="M12.75 22C12.75 16.8914 16.8914 12.75 22 12.75H78C83.1086 12.75 87.25 16.8914 87.25 22V27H12.75V22Z"
        fill="var(--color-primary-transparent)"
      />
      <line x1="12.75" y1="27" x2="87.25" y2="27" stroke="var(--color-border-primary)" strokeWidth="1.25" />
      <line x1="12.75" y1="43" x2="87.25" y2="43" stroke="var(--color-border-secondary)" strokeWidth="1.25" />
      <line x1="12.75" y1="59" x2="87.25" y2="59" stroke="var(--color-border-secondary)" strokeWidth="1.25" />
      <line x1="38" y1="27" x2="38" y2="73.25" stroke="var(--color-border-secondary)" strokeWidth="1.25" />
      <rect x="20" y="18.5" width="12" height="3" rx="1.5" fill="var(--color-primary)" opacity="0.6" />
      <rect x="46" y="18.5" width="22" height="3" rx="1.5" fill="var(--color-primary)" opacity="0.42" />
      <rect x="20" y="33.5" width="11" height="3" rx="1.5" fill="var(--color-text-tertiary)" opacity="0.34" />
      <rect x="46" y="33.5" width="28" height="3" rx="1.5" fill="var(--color-text-tertiary)" opacity="0.26" />
      <rect x="20" y="49.5" width="11" height="3" rx="1.5" fill="var(--color-text-tertiary)" opacity="0.34" />
      <rect x="46" y="49.5" width="20" height="3" rx="1.5" fill="var(--color-text-tertiary)" opacity="0.26" />
      <rect x="20" y="65" width="11" height="3" rx="1.5" fill="var(--color-text-tertiary)" opacity="0.24" />
      <circle
        cx="82"
        cy="66"
        r="12"
        fill="var(--color-background-primary)"
        stroke="var(--color-border-primary)"
        strokeWidth="1.5"
      />
      <circle cx="82" cy="66" r="9.5" fill="var(--color-primary-transparent)" />
      <path
        d="M82 61.5V70.5M77.5 66H86.5"
        stroke="var(--color-primary)"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function NoRecords(props: NoRecordsProps) {
  const { style, sheetIsFiltered, allowAdd, showNewRecord, text, icon, showGenDataFromMingo } = props;
  const [ref, { height }] = useMeasure();
  const canCreate = !sheetIsFiltered && Boolean(allowAdd) && typeof showNewRecord === 'function';
  const showMingoAction =
    !sheetIsFiltered && Boolean(showGenDataFromMingo) && !md.global.SysSettings.hideAIBasicFun;

  return (
    <Con ref={ref} style={style}>
      {!!height && (
        <div
          className={cx('noRecordsInner TxtCenter', {
            Hand: canCreate,
          })}
          onClick={() => {
            if (!canCreate) {
              return;
            }

            showNewRecord();
          }}
        >
          {height > 200 && (icon || <EmptyRecordsIllustration />)}
          <span className="noRecordsText textTertiary Block TxtCenter">
            {text
              ? text
              : sheetIsFiltered
                ? _l('没有符合条件的记录')
                : allowAdd
                  ? _l('暂未添加记录，点击创建')
                  : _l('暂未添加记录')}
          </span>
          {(canCreate || showMingoAction) && (
            <div className="noRecordsActions">
              {canCreate && (
                <button
                  type="button"
                  className="noRecordsCreateBtn"
                  onClick={e => {
                    e.stopPropagation();
                    showNewRecord();
                  }}
                >
                  <svg className="noRecordsCreateIcon" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                    <path
                      d="M8 3.25V12.75M3.25 8H12.75"
                      stroke="currentColor"
                      strokeWidth="1.75"
                      strokeLinecap="round"
                    />
                  </svg>
                  <span>{_l('新建记录')}</span>
                </button>
              )}
              {showMingoAction && (
                <CreateByMingoButton
                  className="noRecordsMingoBtn"
                  onClick={(e?: MouseEvent<HTMLDivElement>) => {
                    e?.stopPropagation?.();
                    window.mingoPendingStartTask = { type: MINGO_TASK_TYPE.CREATE_WORKSHEET_DATA_ASSIGNMENT };
                    emitter.emit('SET_MINGO_VISIBLE');
                  }}
                >
                  {_l('AI 生成示例数据')}
                </CreateByMingoButton>
              )}
            </div>
          )}
        </div>
      )}
    </Con>
  );
}

NoRecords.propTypes = {
  style: PropTypes.shape({}),
  sheetIsFiltered: PropTypes.bool,
  text: PropTypes.node,
  icon: PropTypes.element,
  allowAdd: PropTypes.bool,
  showNewRecord: PropTypes.func,
};
