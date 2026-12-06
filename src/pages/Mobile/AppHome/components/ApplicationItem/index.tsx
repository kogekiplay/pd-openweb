import cx from 'classnames';
import _ from 'lodash';
import styled from 'styled-components';
import { Icon } from 'ming-ui';
import AppIconTile from 'src/components/AppIconTile';
import AppStatus from 'src/pages/AppHomepage/AppCenter/components/AppStatus';
import { transferExternalLinkUrl } from 'src/pages/AppHomepage/AppCenter/utils';
import { generateRandomPassword } from 'src/utils/common';
import { addBehaviorLog } from 'src/utils/project';

const AppItemWrap = styled.div`
  display: flex;
  align-items: center;
  background-color: var(--color-background-tertiary);
  border-radius: var(--radius-md);
  width: calc(50% - 5px);
  height: 56px;
  margin-bottom: 10px;
  padding-left: var(--space-3);
  position: relative;
  &.empty {
    background-color: var(--color-background-primary);
  }
  .appIconTile {
    margin-right: 10px;
    flex-shrink: 0;
  }
  .iconWrap {
    width: ${({ radius }) => radius + 'px'};
    height: ${({ radius }) => radius + 'px'};
    border-radius: var(--radius-md);
    color: var(--color-white);
    font-size: 32px;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    margin-right: 10px;
  }
  .appName {
    min-width: 0;
    padding-right: 10px;
    .name {
      font-size: var(--font-md);
      &.app {
        word-break: break-all;
        text-overflow: ellipsis;
        display: -webkit-box;
        -webkit-box-orient: vertical;
        -webkit-line-clamp: 2;
        overflow: hidden;
        line-height: 18px;
      }
    }
  }
  .appStatusWrap {
    right: -8px;
    top: -10px;
    bottom: unset;
    left: unset;
  }
`;

interface ApplicationItemData {
  id?: string | undefined;
  createType?: number | undefined;
  urlTemplate?: string | undefined;
  projectId?: string | undefined;
  icon?: string | undefined;
  iconUrl?: string | undefined;
  appStatus?: number | undefined;
  fixed?: boolean | undefined;
  isGoodsStatus?: boolean | undefined;
  isNew?: boolean | undefined;
  type?: number | undefined;
  itemId?: string | undefined;
  itemUrl?: string | undefined;
  sectionId?: string | undefined;
  name?: string | undefined;
  itemName?: string | undefined;
  iconColor?: string | undefined;
  onClick?: (() => void) | undefined;
}

interface ApplicationItemProps {
  data?: ApplicationItemData | undefined;
  direction?: string | undefined;
  myPlatformLang?: { key?: string | undefined; value?: string | undefined }[] | undefined;
  className?: string | undefined;
  index?: number | undefined;
  iconSize?: number | undefined;
  radius?: number | undefined;
}

export default function ApplicationItem(props: ApplicationItemProps) {
  const { data = {}, direction = 'vertical', myPlatformLang, ...rest } = props;
  const {
    id,
    createType,
    urlTemplate,
    projectId,
    icon,
    iconUrl,
    appStatus,
    fixed,
    isGoodsStatus,
    isNew,
    type,
    itemId,
    itemUrl,
    sectionId,
    onClick,
  } = data || {};
  const isUpgrade = appStatus === 4;
  const name = _.get(_.find(myPlatformLang, { key: id }), 'value') || data.name;
  const itemName = _.get(_.find(myPlatformLang, { key: itemId }), 'value') || data.itemName;

  const { className, index, iconSize, radius = 40 } = rest;
  const resolvedIconUrl = type ? itemUrl || iconUrl : iconUrl;

  const renderTile = (tileSize: number, tileIconSize: number, radiusToken: 'sm' | 'md' | 'lg' | 'xl') => {
    if (id === 'add') {
      return (
        <div
          className={cx('appIconTile', { iconWrap: direction === 'horizontal' })}
          style={{
            width: tileSize,
            height: tileSize,
            borderRadius: `var(--radius-${radiusToken})`,
            backgroundColor: 'var(--color-background-secondary)',
            border: '1px dashed var(--color-border-primary)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Icon icon={icon || 'plus'} className="Font24 textSecondary" />
        </div>
      );
    }

    if (resolvedIconUrl || !icon) {
      return (
        <AppIconTile
          className="appIconTile"
          icon={icon}
          iconUrl={resolvedIconUrl}
          iconColor={data.iconColor}
          size={tileSize}
          iconSize={tileIconSize}
          radiusToken={radiusToken}
          variant={type ? 'item' : 'app'}
        />
      );
    }

    return (
      <div
        className="iconWrap"
        style={{
          width: tileSize,
          height: tileSize,
          borderRadius: `var(--radius-${radiusToken})`,
          backgroundColor: data.iconColor || 'var(--color-primary-solid)',
        }}
      >
        <Icon icon={icon} style={{ fontSize: tileIconSize, color: 'var(--color-white)' }} />
      </div>
    );
  };

  // 应用/应用项 水平显示
  if (direction === 'horizontal') {
    if (id === 'empty') {
      return (
        <AppItemWrap
          className={cx(`appItem ${className}`, { mRight10: index! % 2 === 0 })}
          key={generateRandomPassword(10)}
        />
      );
    }

    const horizontalRadiusToken = radius >= 52 ? 'xl' : radius >= 30 ? 'md' : 'sm';

    return (
      <AppItemWrap
        radius={radius}
        className={cx(`appItem ${className}`, { mRight10: index! % 2 === 0 })}
        key={id}
        onClick={(e: import('react').MouseEvent<HTMLElement>) => {
          if (type) {
            //应用项
            addBehaviorLog(type === 2 ? 'worksheet' : 'customPage', itemId); // 埋点
            window.mobileNavigateTo(`/mobile/recordList/${id}/${sectionId}/${itemId}`);
            return;
          }

          addBehaviorLog('app', id); // 埋点
          if (createType === 1) {
            e.stopPropagation();
            e.preventDefault();
            window.open(transferExternalLinkUrl(urlTemplate!, projectId!, id!));
            return;
          }

          localStorage.removeItem('currentNavWorksheetId');
          safeLocalStorageSetItem('currentGroupInfo', JSON.stringify({}));
          window.mobileNavigateTo(`/mobile/app/${id}`);
        }}
      >
        {renderTile(radius, iconSize || Math.round(radius * 0.56), horizontalRadiusToken)}
        <div className="appName flex">
          <div className={cx('name', { app: !type, ellipsis: type })}>{type ? itemName : name}</div>
          {type ? <div className="des ellipsis Font12 textTertiary">{name}</div> : null}
        </div>
        {id === 'add' || (!fixed && !isUpgrade && !isNew && isGoodsStatus) ? null : (
          <AppStatus
            className="appStatusWrap"
            isGoodsStatus={isGoodsStatus}
            isNew={isNew}
            fixed={fixed}
            isUpgrade={isUpgrade}
          />
        )}
      </AppItemWrap>
    );
  }

  if (id === 'empty') {
    return <div className="myAppItemWrap InlineBlock" key={generateRandomPassword(10)} />;
  }

  return (
    <div className="myAppItemWrap InlineBlock" key={`${data.id}-${generateRandomPassword(10)}`}>
      <div
        className="myAppItem mTop24"
        onClick={e => {
          if (id !== 'add') {
            addBehaviorLog('app', id); // 埋点
          }

          if (createType === 1) {
            e.stopPropagation();
            e.preventDefault();
            window.open(transferExternalLinkUrl(urlTemplate!, projectId!, id!));
            return;
          }

          localStorage.removeItem('currentNavWorksheetId');
          safeLocalStorageSetItem('currentGroupInfo', JSON.stringify({}));
          onClick ? onClick() : window.mobileNavigateTo(`/mobile/app/${id}`);
        }}
      >
        <div
          className="myAppItemDetail TxtCenter Relative"
          style={{ backgroundColor: 'transparent', borderRadius: 'var(--radius-xl)' }}
        >
          {renderTile(56, 30, 'xl')}
          {id === 'add' || (!fixed && !isUpgrade && !isNew && isGoodsStatus) ? null : (
            <AppStatus isGoodsStatus={isGoodsStatus} isNew={isNew} fixed={fixed} isUpgrade={isUpgrade} />
          )}
        </div>
        <span className="breakAll LineHeight16 Font13 mTop10 contentText" style={{ WebkitBoxOrient: 'vertical' }}>
          {name}
        </span>
      </div>
    </div>
  );
}
