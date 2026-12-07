import type { CSSProperties } from 'react';

interface WorkSheetGroupItem {
  workSheetId: string;
  workSheetName?: string | undefined;
  status: number;
  type: number;
  navigateHide?: boolean | undefined;
}
interface WorkSheetGroupProps {
  appItem: WorkSheetGroupItem & {
    icon?: string | undefined;
    iconUrl?: string | undefined;
    layerIndex: number;
    firstGroupIndex?: number | undefined;
    items?: WorkSheetGroupItem[] | undefined;
  };
  appPkg: any;
  sheetListVisible: boolean;
  isCharge?: boolean | undefined;
  activeSheetId?: string | undefined;
  [key: string]: any;
}

import { Fragment, useEffect, useState } from 'react';
import cx from 'classnames';
import _ from 'lodash';
import Trigger from '@rc-component/trigger';
import { Icon, SvgIcon } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import { canEditApp } from 'src/pages/worksheet/redux/actions/util';
import { getTranslateInfo } from 'src/utils/app';
import Drag from './Drag';
import { shouldToggleGroupOnClick } from './dragSortUtils';
import MoreOperation from './MoreOperation';
import WorkSheetItem, { convertColor } from './WorkSheetItem';
import useGroupHeight from './useGroupHeight';

export default function WorkSheetGroup(props: WorkSheetGroupProps) {
  const { appItem, ...otherProps } = props;
  const { sheetListVisible, isCharge, activeSheetId, appPkg } = otherProps;
  const { workSheetId, icon, iconUrl, status, layerIndex, items = [] } = appItem;
  const { id, iconColor, viewHideNavi, currentPcNaviStyle, themeType, displayIcon = '', hideFirstSection } = appPkg;
  const workSheetName = getTranslateInfo(id, null, workSheetId).name || appItem.workSheetName;
  const childrenOpenKey = `${workSheetId}-open`;
  const isOperation = appPkg.permissionType === 2;
  const childrenItems =
    (isCharge || isOperation) && viewHideNavi
      ? items
      : items.filter(item => [1, 4].includes(item.status) && !item.navigateHide);
  const isCurrentChildren = !!_.find(childrenItems, { workSheetId: activeSheetId });
  const darkColor = [1, 3].includes(currentPcNaviStyle) && !['light'].includes(themeType);
  const [childrenVisible, setChildrenVisible] = useState(
    localStorage.getItem(childrenOpenKey) ? true : isCurrentChildren,
  );
  const [popupVisible, setPopupVisible] = useState(false);
  const [isDrag, setIsDrag] = useState(false);
  const groupItemsRef = useGroupHeight(
    sheetListVisible && childrenVisible && !isDrag,
    sheetListVisible && !isDrag,
  );
  const isActive = !childrenVisible && isCurrentChildren;
  const showIcon =
    currentPcNaviStyle === 3 && hideFirstSection && appItem.firstGroupIndex === 0
      ? true
      : displayIcon.split('')[1] === '1';
  const isEditApp = canEditApp(_.get(appPkg, ['permissionType']), _.get(appPkg, ['isLock']));

  useEffect(() => {
    if (!sheetListVisible) {
      setChildrenVisible(false);
    }
  }, [sheetListVisible]);

  const svgColor = () => {
    if (darkColor) {
      return 'var(--color-on-app-paper-90)';
    } else if ([1, 3].includes(currentPcNaviStyle)) {
      return isActive || ['light'].includes(themeType) ? iconColor : 'var(--color-text-secondary)';
    } else {
      return isActive ? iconColor : 'var(--color-text-secondary)';
    }
  };

  const bgColor = () => {
    if ([1, 3].includes(currentPcNaviStyle) && !['light'].includes(themeType)) {
      return themeType === 'theme' ? 'var(--color-on-app-ink-24)' : 'var(--color-on-app-paper-30)';
    } else {
      return convertColor(iconColor);
    }
  };

  const renderGroupItems = () => {
    return childrenItems.map((item, index: number) => (
      <WorkSheetItem
        key={item.workSheetId}
        className={cx({ pLeft40: sheetListVisible })}
        disableTooltip={true}
        appItem={{
          ...item,
          parentId: workSheetId,
          parentStatus: status,
          layerIndex: layerIndex + 1,
          isAppItem: item.type !== 2,
          index,
        }}
        {...otherProps}
      />
    ));
  };

  const renderIcon = () => {
    let icon = 'visibility_off';

    if (status === 3) {
      icon = 'desktop_off';
    }

    if (status === 4) {
      icon = 'mobile_off';
    }

    return (
      [2, 3, 4].includes(status) && (
        <Tooltip
          placement="right"
          title={_l('仅系统角色在导航中可见（包含管理员、开发者），应用项权限依然遵循角色权限原则')}
        >
          <Icon
            className="Font16 mRight10 visibilityIcon"
            icon={icon}
            style={{
              color: 'var(--color-warning)',
            }}
          />
        </Tooltip>
      )
    );
  };

  const renderContent = () => {
    return (
      <Drag
        appItem={appItem}
        appPkg={appPkg}
        isCharge={isCharge}
        onDragStart={() => {
          setIsDrag(true);
        }}
        onDragEnd={() => {
          setIsDrag(false);
        }}
      >
        <div
          className={cx('workSheetItem flexRow workSheetGroup', `workSheetItem-${workSheetId}`)}
          onClick={e => {
            if (sheetListVisible) {
              if (shouldToggleGroupOnClick(e.target, e.currentTarget as unknown as Parameters<typeof shouldToggleGroupOnClick>[1])) {
                if (!childrenVisible) {
                  localStorage.setItem(childrenOpenKey, '1');
                } else {
                  localStorage.removeItem(childrenOpenKey);
                }
                setChildrenVisible(!childrenVisible);
              }
            } else {
              setPopupVisible(!popupVisible);
            }
          }}
          style={{
            backgroundColor: (isActive && bgColor()) as CSSProperties['backgroundColor'],
          }}
        >
          <div className="NoUnderline valignWrapper h100 nameWrap">
            {showIcon && (
              <div className="iconWrap mRight10">
                <SvgIcon
                  url={iconUrl ? iconUrl : `${md.global.FileStoreConfig.pubHost}/customIcon/${icon}.svg`}
                  fill={svgColor()}
                  size={22}
                />
              </div>
            )}
            <span
              className={cx('name ellipsis Font14 mRight10', { bold: isActive })}
              title={workSheetName}
              style={{
                color: darkColor
                  ? currentPcNaviStyle === 3
                    ? 'var(--color-on-app-paper-90)'
                    : 'var(--color-white)'
                  : isActive
                    ? iconColor
                    : undefined,
              }}
            >
              {workSheetName}
            </span>
            {isEditApp && renderIcon()}
          </div>
          {isCharge && (
            <MoreOperation {...props} isGroup>
              <div className="rightArea mRight10 moreBtn">
                <Icon icon="more_horiz" className="Font18 moreIcon" />
              </div>
            </MoreOperation>
          )}
          {sheetListVisible &&
            (childrenVisible ? (
              <Icon className="Font16 arrowIcon" icon="arrow-up-border" />
            ) : (
              <Icon className="Font16 arrowIcon" icon="arrow-down-border" />
            ))}
        </div>
        {sheetListVisible && (
          <div ref={groupItemsRef} className="groupItems overflowHidden">
            {renderGroupItems()}
          </div>
        )}
      </Drag>
    );
  };

  return (
    <Fragment>
      {sheetListVisible ? (
        renderContent()
      ) : (
        <Trigger
          popupVisible={childrenItems.length ? popupVisible : false}
          onPopupVisibleChange={setPopupVisible}
          action={['hover']}
          popupAlign={{ points: ['tl', 'tr'], offset: [0, -5], overflow: { adjustX: true, adjustY: true } }}
          popup={
            <div className="card z-depth-2 pTop5 pBottom5">
              <div className="workSheetLeft BorderRight0">{renderGroupItems()}</div>
            </div>
          }
        >
          <div>{renderContent()}</div>
        </Trigger>
      )}
    </Fragment>
  );
}
