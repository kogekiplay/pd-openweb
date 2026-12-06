import type { ComponentProps, MouseEventHandler, ReactNode } from 'react';
import { Fragment } from 'react';
import cx from 'classnames';
import _ from 'lodash';
import PropTypes from 'prop-types';
import styled from 'styled-components';
import { Icon, Switch, UpgradeIcon } from 'ming-ui';
import { buriedUpgradeVersionDialog } from 'src/components/upgradeVersion';
import { getFeatureStatus } from 'src/utils/project';

const ConfigItemWrap = styled.div`
  padding: 0 var(--space-8);
  &.hoverStyle:hover {
    background: var(--color-background-hover);
  }
  .content {
    padding: var(--space-6) var(--space-6) var(--space-6) 0;
    border-bottom: 1px solid var(--color-border-secondary);
  }
`;

type Feature = {
  key: string;
  icon?: string | undefined;
  title?: ReactNode;
  description?: ReactNode;
  showSlideIcon?: boolean;
  showSwitch?: boolean;
  switchChecked?: boolean;
  showSetting?: boolean;
  customContent?: ReactNode;
  featureId?: number | undefined;
  onClick?: () => void;
  isEnabled?: boolean;
  clickSwitch?: ComponentProps<typeof Switch>['onClick'];
  clickSetting?: MouseEventHandler<HTMLSpanElement>;
};

export default function FeatureListWrap(props: { projectId: string | null | undefined; configs: (Feature | false)[] }) {
  const { projectId, configs } = props;

  return (
    <Fragment>
      {configs.map(item => {
        const {
          key,
          icon,
          title,
          description,
          showSlideIcon,
          showSwitch,
          switchChecked,
          showSetting,
          customContent,
          featureId,
          onClick = () => {},
          isEnabled,
          clickSwitch = () => {},
          clickSetting = () => {},
        } = item as Feature;

        const featureType = getFeatureStatus(projectId, featureId);

        if (!_.isUndefined(featureId) && !featureType) return undefined;

        return (
          <ConfigItemWrap
            key={key}
            className={cx({ hoverStyle: showSlideIcon, Hand: showSlideIcon })}
            onClick={() => {
              if (featureId && featureType === '2') {
                buriedUpgradeVersionDialog(projectId!, featureId);
                return;
              }

              onClick();
            }}
          >
            <div className="content flexRow alignItemsCenter">
              <div className="flex minWidth0">
                <div className="bold mBottom5 Font14">
                  {icon && <Icon icon={icon} className="textTertiary Font18 mRight8" />}
                  {title}
                  {!_.isUndefined(featureId) && featureType === '2' && <UpgradeIcon />}
                </div>
                {description && <div className={cx('textTertiary', { mTop5: customContent })}>{description}</div>}
                {customContent && <div className="mTop5">{customContent}</div>}
              </div>
              {showSetting && (
                <span className="colorPrimary Hand mRight20" onClick={clickSetting}>
                  {_l('设置')}
                </span>
              )}
              {showSwitch && <Switch checked={switchChecked} onClick={clickSwitch} />}
              {showSlideIcon && (
                <div className="flexRow alignItemsCenter">
                  {isEnabled && <span className="Green mRight20 Font14 bold">{_l('已启用')}</span>}
                  <Icon icon="arrow-right-border" className="Font18 textTertiary Right Hand" />
                </div>
              )}
            </div>
          </ConfigItemWrap>
        );
      })}
    </Fragment>
  );
}

FeatureListWrap.propTypes = {
  projectId: PropTypes.string,
  configs: PropTypes.arrayOf(
    PropTypes.oneOfType([
      PropTypes.shape({
        key: PropTypes.string,
        icon: PropTypes.string,
        title: PropTypes.string,
        description: PropTypes.string,
        clickFuncName: PropTypes.string,
        featureId: PropTypes.number,
      }),
    ]),
  ),
  onClick: PropTypes.func,
};
