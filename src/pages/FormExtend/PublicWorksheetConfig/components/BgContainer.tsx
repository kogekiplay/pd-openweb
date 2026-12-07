import { useState } from 'react';
import type { ReactNode } from 'react';
import cx from 'classnames';
import PropTypes from 'prop-types';
import styled from 'styled-components';
import { browserIsMobile } from 'src/utils/common';

const Bg = styled.div`
  overflow: hidden;
  position: relative;
  .bgHeader {
    position: absolute;
    width: 100%;
    background-size: cover !important;
    background-position: center !important;
  }
  .userAvatar {
    z-index: 100;
    position: absolute;
    top: 20px;
    right: 20px;
    width: 40px;
    height: 40px;
    border-radius: 50%;
  }
`;
const Mask = styled.div`
  position: absolute;
  width: 100%;
  height: 300px;
  background-color: var(--color-overlay-ink-5);
`;

const loadTooltip = () => import(/* webpackChunkName: "form-tooltip" */ 'ming-ui/antd-components/Tooltip');

function DesktopAvatar({ avatar, name }: { avatar: string; name: string }) {
  const [Tooltip, setTooltip] = useState<Awaited<ReturnType<typeof loadTooltip>>['default']>();
  const [hovered, setHovered] = useState(false);

  const image = (
    <img
      src={avatar}
      className="userAvatar"
      onMouseEnter={() => {
        setHovered(true);
        if (!Tooltip) void loadTooltip().then(({ default: Component }) => setTooltip(() => Component), () => {});
      }}
      onMouseLeave={() => setHovered(false)}
    />
  );
  return Tooltip ? (
    <Tooltip title={name} placement="bottom" open={hovered} onOpenChange={setHovered}>
      {image}
    </Tooltip>
  ) : image;
}

export default function FormContainer(props: {
  className?: string | undefined;
  children?: ReactNode;
  theme?: string | undefined;
  mask?: boolean | undefined;
  coverUrl?: string | null | undefined;
  isDisplayAvatar?: boolean | undefined;
  compactNoCover?: boolean | undefined;
}) {
  const { className, children, theme, mask, coverUrl = '', isDisplayAvatar, compactNoCover = false } = props;

  return (
    <Bg className={cx(className, { compactNoCover })}>
      {isDisplayAvatar &&
        md.global.Account.avatar &&
        (browserIsMobile() ? (
          <img src={md.global.Account.avatar} className="userAvatar" />
        ) : (
          <DesktopAvatar avatar={md.global.Account.avatar} name={md.global.Account.fullname} />
        ))}
      {!compactNoCover && (
        <div
          className="bgHeader"
          style={{
            height: 300,
            background: coverUrl ? `${theme} url(${coverUrl})` : theme,
          }}
        ></div>
      )}
      {!compactNoCover && mask && <Mask />}
      {children}
    </Bg>
  );
}

FormContainer.propTypes = {
  className: PropTypes.string,
  children: PropTypes.oneOfType([PropTypes.element, PropTypes.arrayOf(PropTypes.element)]),
  themeIndex: PropTypes.number,
  coverUrl: PropTypes.string,
  compactNoCover: PropTypes.bool,
};
