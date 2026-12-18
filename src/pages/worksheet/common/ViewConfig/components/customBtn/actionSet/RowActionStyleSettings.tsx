import React from 'react';
import { Popover } from 'antd';
import cx from 'classnames';
import { Checkbox, Icon } from 'ming-ui';
import NumInput from 'src/pages/worksheet/common/ViewConfig/components/NumInput.jsx';
import { BTN_TYPE, defaultOperateBtnCount, maxNum } from '../config';
import { AnimationWrap, WrapCount, WrapPopover } from './ActionSetStyled';

type ActionStyle = {
  style?: number;
  icon?: number;
  btncount?: number | string;
  primarycount?: number | string;
  hidedisabled?: number | string;
};

function resolveCount(raw: number | string | undefined, fallback: number): number {
  if (raw === undefined || raw === null || raw === '') {
    return fallback;
  }
  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) {
    return fallback;
  }
  return Math.min(maxNum, Math.max(0, Math.trunc(parsed)));
}

export default function RowActionStyleSettings({
  acstyle,
  onChangeAcStyle,
}: {
  acstyle: ActionStyle;
  onChangeAcStyle: (style: ActionStyle) => void;
}) {
  const safeStyle = acstyle || {};
  const { style = 1 } = safeStyle;
  const resolvedBtnCount = resolveCount(safeStyle.btncount, defaultOperateBtnCount);
  const resolvedPrimaryCount = resolveCount(safeStyle.primarycount, 1);
  const hideDisabled = Number(safeStyle.hidedisabled ?? 1) !== 0;

  return (
    <React.Fragment>
      <p className="Bold textSecondary Font13 mTop20  mBottom0 flexRow">
        <span className="flex">{_l('按钮样式')}</span>
        {style !== 3 && (
          <Checkbox
            className="hideBtn InlineFlex"
            text={_l('显示图标')}
            checked={safeStyle.icon !== 0}
            onClick={() => {
              onChangeAcStyle({ icon: safeStyle.icon !== 0 ? 0 : 1 });
            }}
          />
        )}
      </p>
      <AnimationWrap className="mTop10">
        {BTN_TYPE.map(item => (
          <div
            key={item.value}
            className={cx('animaItem overflow_ellipsis', { active: style === item.value })}
            onClick={() => {
              onChangeAcStyle({ style: item.value });
            }}
          >
            {item.txt}
          </div>
        ))}
      </AnimationWrap>
      <WrapCount className="flexRow alignItemsCenter mTop25">
        <span>{_l('显示按钮数量')}</span>
        <div className="mLeft12 showCount flexRow alignItemsCenter">
          <NumInput
            className="flex"
            minNum={0}
            maxNum={maxNum}
            value={resolvedBtnCount}
            onChange={(value: number) => {
              const clamped = Math.min(maxNum, Math.max(0, Math.trunc(value)));

              if (clamped !== resolvedBtnCount) {
                onChangeAcStyle({ btncount: JSON.stringify(clamped) });
              }
            }}
          />
        </div>
        <span className="pLeft10">，{_l('超出后放在更多菜单中')}</span>
      </WrapCount>
      {![2, 3].includes(style) && (
        <WrapCount className="flexRow alignItemsCenter mTop15">
          <span>{_l('首要按钮数量')}</span>
          <div className="mLeft12 showCount flexRow alignItemsCenter">
            <NumInput
              className="flex"
              minNum={0}
              maxNum={maxNum}
              value={resolvedPrimaryCount}
              onChange={(value: number) => {
                const clamped = Math.min(maxNum, Math.max(0, Math.trunc(value)));

                if (clamped !== resolvedPrimaryCount) {
                  onChangeAcStyle({ primarycount: JSON.stringify(clamped) });
                }
              }}
            />
          </div>
          <Popover
            content={
              <WrapPopover className="Font13">
                <div>
                  {_l(
                    '通过首要按钮来强调主要操作。如：设置1个首要按钮，则第一个按钮显示为实心颜色。其他按钮则被显示为空心线框',
                  )}
                </div>
                <div className="textTertiary Bold Font13 mTop16">{_l('示例：')}</div>
                <div className="btns mTop12">
                  <div className="btn first">
                    <Icon type="send_8" className="first" />
                    <span className="mLeft2 Bold">{_l('创建订单')}</span>
                  </div>
                  <div className="btn mLeft8">
                    <Icon type="print" />
                    <span className="mLeft2 Bold">{_l('打印')}</span>
                  </div>
                  <div className="btn mLeft8">
                    <Icon type="trash" className="del" />
                    <span className="mLeft2 Bold">{_l('删除')}</span>
                  </div>
                </div>
              </WrapPopover>
            }
            trigger="hover"
          >
            <Icon icon="help" className="Font16 textTertiary mLeft8 TxtMiddle" />
          </Popover>
        </WrapCount>
      )}
      <div className="mTop15">
        <Checkbox
          className="hideBtn InlineFlex"
          text={_l('隐藏不可用的动作')}
          checked={hideDisabled}
          onClick={() => {
            onChangeAcStyle({ hidedisabled: hideDisabled ? 0 : 1 });
          }}
        />
      </div>
    </React.Fragment>
  );
}
