import { Fragment, useEffect, useState } from 'react';
import cx from 'classnames';
import _ from 'lodash';
import styled from 'styled-components';
import { Dialog, Icon } from 'ming-ui';
import { PLATFORM_PRIMARY } from 'src/common/theme/palette';
import WidgetColor from './WidgetColor';

const DynamicColorWrap = styled.div`
  display: flex;
  align-items: center;
  margin-bottom: var(--space-3);
  input {
    width: 140px;
    height: 36px;
    border-radius: var(--radius-sm);
    padding: 0 var(--space-3);
    box-sizing: border-box;
    border: 1px solid var(--color-border-primary);
    margin-left: var(--space-3);
    &.disabled {
      background: var(--color-background-secondary);
      border: 1px solid var(--color-background-secondary);
    }
  }
  .iconOp {
    color: var(--color-text-tertiary);
    cursor: pointer;
    font-size: var(--font-xl);
    &:hover {
      color: var(--color-text-secondary);
    }
    &.disabled {
      color: var(--color-border-primary) !important;
      cursor: not-allowed;
    }
  }
`;

const defaultColor = PLATFORM_PRIMARY;

export default function NumberDynamicColor(props: any) {
  const { colors = [], max, handleChange, onClose } = props;
  const [dynamicColor, setDynamicColor] = useState(colors);

  useEffect(() => {
    if (!colors.length) {
      setDynamicColor([{ key: max, value: defaultColor }]);
    }
  }, []);

  const onChange = (obj: any, index: number) => {
    const newColors = dynamicColor.map((co: any, idx: number) => (idx === index ? Object.assign({}, co, obj) : co));
    setDynamicColor(newColors);
  };

  return (
    <Dialog
      visible
      width={500}
      title={_l('动态颜色')}
      okText={_l('确定')}
      cancelText={_l('取消')}
      onCancel={onClose}
      onOk={() => {
        handleChange(dynamicColor.filter((i: any) => i.key));
        onClose();
      }}
    >
      <Fragment>
        <div className="textTertiary mBottom24">
          {_l('为进度区间设置颜色。当鼠标悬停或字段值在对应区间，显示该区间设置的颜色。')}
        </div>
        {dynamicColor.map((item: any, index: number) => {
          const deleteDisabled = dynamicColor.length === 1;
          return (
            <DynamicColorWrap key={index}>
              <span>{_l('当数值≤')}</span>
              <input
                name="numberDynamicColor"
                autoComplete="off"
                value={item.key}
                disabled={item.key === max}
                onChange={e => onChange({ key: e.target.value }, index)}
                onBlur={() => {
                  const sortColor = _.orderBy(
                    dynamicColor,
                    function (o) {
                      return Number(o.key);
                    },
                    ['desc'],
                  );
                  setDynamicColor(sortColor);
                }}
              />
              <span className="mLeft12 mRight12">{_l('颜色为')}</span>
              <WidgetColor color={item.value} handleChange={(color: any) => onChange({ value: color }, index)} />
              <Icon
                icon="remove_circle_outline"
                className={cx('iconOp mLeft20', { disabled: deleteDisabled })}
                onClick={() => {
                  if (deleteDisabled) return;
                  setDynamicColor(dynamicColor.filter((_i: any, dx: number) => dx !== index));
                }}
              />
              <Icon
                icon="add_circle_outline"
                className="iconOp mLeft12"
                onClick={() => {
                  setDynamicColor([
                    ...dynamicColor.slice(0, index + 1),
                    { key: '', value: defaultColor },
                    ...dynamicColor.slice(index + 1),
                  ]);
                }}
              />
            </DynamicColorWrap>
          );
        })}
      </Fragment>
    </Dialog>
  );
}
