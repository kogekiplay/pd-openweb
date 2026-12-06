import { Fragment } from 'react';
import type { ReactNode } from 'react';
import cx from 'classnames';
import { any, bool, element, func, string } from 'prop-types';
import styled from 'styled-components';
import { Icon, Button, Input, Support, UpgradeIcon } from 'ming-ui';

const HeaderWrap = styled.div`
  margin-bottom: var(--space-6);
  .content {
    height: 40px;
  }
  .searchWrap {
    display: flex;
    align-items: center;
    width: 200px;
    height: 36px;
    background: var(--color-background-primary);
    border: 1px solid var(--color-border-secondary);
    border-radius: var(--radius-pill);
    padding: 0 var(--space-3);
    margin-left: var(--space-5);
    overflow: hidden;
    .ming.Input {
      flex: 1;
      border: none;
      background-color: inherit;
      padding: 0 7px;
    }
  }
  .needUpgrade {
    background: var(--color-border-secondary);
    color: var(--color-text-title);
    &:hover {
      background: var(--color-border-primary);
    }
  }
`;

type HeaderProps = {
  warpClassName?: string | undefined;
  title?: ReactNode;
  showSearch?: boolean | undefined;
  placeholder?: string | undefined;
  addIcon?: string | undefined;
  addBtnName?: ReactNode;
  needUpgrade?: boolean | undefined;
  description?: ReactNode;
  extraElement?: ReactNode;
  extraTitleElement?: ReactNode;
  link?: string | undefined;
  customBtn?: ReactNode;
  handleSearch?: ((...args: never[]) => void) | undefined;
  handleAdd?: React.ComponentProps<typeof Button>['onClick'];
  [key: string]: unknown;
};

export default function AppSettingHeader(props: HeaderProps) {
  const {
    warpClassName,
    title,
    showSearch,
    placeholder,
    addIcon,
    addBtnName,
    needUpgrade,
    description,
    extraElement,
    extraTitleElement,
    link,
    customBtn,
    handleSearch = () => {},
    handleAdd = () => {},
  } = props;

  return (
    <HeaderWrap className={warpClassName}>
      <div className="flexRow alignItemsCenter content">
        <div className="Font17 bold flex">
          <span>{title}</span>
          {extraTitleElement && <Fragment>{extraTitleElement}</Fragment>}
        </div>
        {extraElement && <Fragment>{extraElement}</Fragment>}
        {showSearch && (
          <div className="searchWrap">
            <Icon icon="search" className="Font18 textTertiary" />
            <Input className="flex" placeholder={_l('搜索') || placeholder} onChange={handleSearch as React.ComponentProps<typeof Input>['onChange']} />
          </div>
        )}
        {addBtnName ? (
          <Button
            className={cx(`mLeft20 pLeft20 pRight20 hoverBgColorPrimaryDark`, { needUpgrade })}
            type="primary"
            radius
            onClick={handleAdd}
          >
            <Icon icon={addIcon ? addIcon : 'plus'} className="Font12 mRight5" />
            {addBtnName}
            {needUpgrade && <UpgradeIcon />}
          </Button>
        ) : customBtn ? (
          customBtn
        ) : null}
      </div>
      {description && (
        <div>
          <span className="textSecondary TxtMiddle">{description}</span>
          {link && <Support text={_l('帮助')} type={3} href={link} />}
        </div>
      )}
    </HeaderWrap>
  );
}

AppSettingHeader.propTypes = {
  warpClassName: string,
  title: string,
  showSearch: bool,
  placeholder: string,
  handleSearch: func,
  addBtnName: string,
  needUpgrade: bool,
  description: string,
  extraElement: any,
  extraTitleElement: any,
  handleAdd: func,
  link: string,
  customBtn: element, // 自定义添加按钮
};
