import cx from 'classnames';
import { bool, element, func, shape, string } from 'prop-types';
import styled from 'styled-components';
import { SvgIcon } from 'ming-ui';
import type { CSSProperties, MouseEventHandler, ReactNode } from 'react';

const Con = styled.div`
  display: inline-block;
  cursor: pointer;
  color: var(--color-text-title);
  padding: 0px var(--space-3);
  height: 28px;
  line-height: 28px;
  border-radius: var(--radius-sm);
  white-space: nowrap;
  &:hover {
    background: var(--color-background-hover);
  }
  &.disabled {
    cursor: not-allowed !important;
    opacity: 0.5;
  }
  .svgIcon {
    margin-right: var(--space-1);
  }
`;

const Icon = styled.span`
  margin-right: var(--space-1);
  font-size: var(--font-xl);
  vertical-align: middle;
  color: var(--color-text-secondary);
`;

const Text = styled.span`
  vertical-align: middle;
  font-size: var(--font-sm);
`;

interface IconTextProps {
  disabled?: boolean | undefined;
  className?: string | undefined;
  icon?: string | undefined;
  text?: ReactNode;
  title?: string | undefined;
  iconColor?: string | undefined;
  style?: CSSProperties | undefined;
  onClick?: MouseEventHandler<HTMLDivElement> | undefined;
  textCmp?: (() => ReactNode) | undefined;
  iconUrl?: string | undefined;
  dataEvent?: string | undefined;
}

export default function IconText(props: IconTextProps) {
  const { disabled, className, icon, text, iconColor, style, onClick, textCmp, iconUrl, dataEvent = '' } = props;
  return (
    <Con className={cx(className, { disabled })} style={style} onClick={onClick} data-event={dataEvent}>
      {icon &&
        (!!iconUrl && icon.endsWith('_svg') ? (
          <SvgIcon className="svgIcon InlineBlock" addClassName="TxtMiddle" url={iconUrl} fill={iconColor} size={18} />
        ) : (
          <Icon className={cx('icon icon-' + icon)} style={iconColor ? { color: iconColor } : {}} />
        ))}
      <Text className={cx('text')}>{textCmp ? textCmp() : text}</Text>
    </Con>
  );
}

IconText.propTypes = {
  icon: string,
  style: shape({}),
  disabled: bool,
  className: string,
  text: string,
  iconColor: string,
  after: element,
  onClick: func,
};
