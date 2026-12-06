import type { ReactNode } from 'react';
import cx from 'classnames';
import PropTypes from 'prop-types';
import styled from 'styled-components';
import { Tooltip } from 'ming-ui/antd-components';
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
          <Tooltip title={md.global.Account.fullname} placement="bottom">
            <img src={md.global.Account.avatar} className="userAvatar" />
          </Tooltip>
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
