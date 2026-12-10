import cx from 'classnames';
import styled from 'styled-components';
import Beta from 'src/pages/AppSettings/components/Beta';
import { navigateTo } from 'src/router/navigateTo';
import Icon from './Icon';
import UpgradeIcon from './UpgradeIcon';

const Wrap = styled.ul`
  margin: var(--space-3) 14px 0;
  li {
    padding: 14px;
    color: var(--color-text-title);
    font-size: var(--font-md);
    cursor: pointer;
    background: var(--color-background-primary) 0% 0% no-repeat padding-box;
    border: 1px solid var(--color-border-secondary);
    box-sizing: border-box;

    .Icon {
      width: 30px;
      color: var(--color-text-secondary);
      text-align: left;
      font-size: var(--font-xl);
      font-weight: normal;
    }
    &.current {
      background: var(--color-primary-transparent-light);
      border-color: var(--color-primary);
      box-shadow: inset 0 0 0 1px var(--color-primary);
      color: var(--color-primary-text);
      box-sizing: border-box;
      z-index: 1;
      position: relative;
      .Icon,
      .icon {
        color: var(--color-primary);
      }
    }
    p {
      color: var(--color-text-tertiary);
      margin-bottom: 0;
    }
  }
  li + li {
    margin-top: -1px;
  }
  li:first-child {
    border-radius: var(--radius-sm) var(--radius-sm) 0px 0px;
  }
  li:last-child {
    border-radius: 0px 0px var(--radius-sm) var(--radius-sm);
  }

  .verticalTxtBottom {
    vertical-align: text-bottom;
  }
`;

export default function CardNav(props: {
  currentNav?: string | undefined;
  navList?: Array<{
    icon: string;
    title: React.ReactNode;
    description?: React.ReactNode;
    url: string;
    showBeta?: boolean | undefined;
    showUpgradeIcon?: boolean | undefined;
    onClick?: () => void;
  }>;
}) {
  const { navList = [], currentNav } = props;

  return (
    <Wrap>
      {navList.map(item => {
        const { icon, title, description, url, showBeta, showUpgradeIcon, onClick } = item;
        const routerKey = url.split('/').pop();

        return (
          <li
            key={url}
            className={cx({ current: currentNav === routerKey })}
            onClick={() => (onClick ? onClick() : navigateTo(url))}
          >
            <div className="">
              <Icon icon={icon} className="aliasIcon" />
              <span className="flex mLeft12 Bold">{title}</span>
              {showBeta && <Beta className="verticalTxtBottom" />}
              {showUpgradeIcon && <UpgradeIcon className="verticalTxtBottom" />}
            </div>
            {description && <p className="mTop5 Font12">{description}</p>}
          </li>
        );
      })}
    </Wrap>
  );
}
