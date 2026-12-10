import { useEffect, useMemo, useState } from 'react';
import styled from 'styled-components';
import { Checkbox, Icon, SvgIcon } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';

const TreeWrap = styled.div`
  flex: 1;
  min-height: 0;
  margin-top: var(--space-3);
  overflow-y: auto;
  .treeRow {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 10px;
    height: 40px;
    font-size: var(--font-sm);
    color: var(--color-text-title);
    cursor: pointer;
    &:not(.isAppRow):hover {
      background-color: var(--color-background-hover);
    }
    &.isAppRow {
      height: 50px;
      font-weight: 600;
      border-bottom: 1px solid var(--color-border-primary);
      .iconWrap {
        margin-left: 10px;
        svg {
          width: 20px !important;
          height: 20px !important;
        }
      }
    }
    .rowLeft {
      display: flex;
      align-items: center;
      flex: 1;
      min-width: 0;
      .treeNodeMain {
        display: flex;
        align-items: center;
        flex: 1;
        min-width: 0;
      }
    }
    .arrowIcon,
    .arrowPlaceholder {
      width: 16px;
      height: 16px;
      display: flex;
      align-items: center;
      justify-content: center;
      margin-right: var(--space-2);
    }
    .arrowIcon {
      color: var(--color-text-tertiary);
      cursor: pointer;
      &:hover {
        color: var(--color-text-primary);
      }
    }
    .iconWrap {
      width: 30px;
      height: 30px;
      border-radius: var(--radius-sm);
      display: flex;
      align-items: center;
      justify-content: center;
      margin-right: var(--space-2);
      svg {
        width: 16px;
        height: 16px;
      }
    }
    .rowName {
      flex: 1;
      min-width: 0;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .rowRight {
      margin-left: var(--space-3);
      flex-shrink: 0;
      .autoStarIcon.icon {
        font-size: var(--font-lg);
        color: var(--color-text-disabled);
        &:hover {
          color: var(--color-mingo);
        }
      }
    }
  }
`;

interface TreeItemView {
  id: string;
  level: number;
  isGroup?: boolean | undefined;
  name?: string | undefined;
  icon?: string | undefined;
  iconUrl?: string | undefined;
  reason?: string | undefined;
}

interface TreeProps {
  appInfo?: { name?: string | undefined; iconColor?: string | undefined; iconUrl?: string | undefined } | undefined;
  treeData: TreeItemView[];
  optimizedMap?: (Record<string, Pick<TreeItemView, 'name' | 'icon' | 'reason'> | undefined> & {
    app?: Pick<TreeItemView, 'name' | 'icon' | 'reason'> | undefined;
  }) | undefined;
  isLine?: boolean | undefined;
  editName?: boolean | undefined;
  editIcon?: boolean | undefined;
  disabled?: boolean | undefined;
  selectedIds?: string[] | undefined;
  onSelectedIdsChange?: ((ids: string[]) => void) | undefined;
}

const buildIconFileNameByStyle = (iconName: string, isLineStyle: boolean) => {
  if (!iconName) return iconName;
  if (isLineStyle) {
    return iconName.endsWith('_line') ? iconName : `${iconName}_line`;
  }

  return iconName.endsWith('_line') ? iconName.replace(/_line$/, '') : iconName;
};
const buildCustomIconUrl = (iconName: string) => (iconName ? `https://fp1.mingdaoyun.cn/customIcon/${iconName}.svg` : undefined);

export default function WorksheetItemTree({
  appInfo,
  treeData,
  optimizedMap = {},
  isLine = false,
  editName = true,
  editIcon = true,
  disabled = false,
  selectedIds = [],
  onSelectedIdsChange,
}: TreeProps) {
  const [expandedIds, setExpandedIds] = useState(() => {
    const next = new Set<string>();
    treeData.forEach(item => {
      if (item.isGroup) {
        next.add(item.id);
      }
    });
    return next;
  });

  useEffect(() => {
    const next = new Set<string>();
    treeData.forEach(item => {
      if (item.isGroup) {
        next.add(item.id);
      }
    });
    setExpandedIds(next);
  }, [treeData]);

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);

  const mergedTreeData = useMemo(
    () =>
      treeData.map(item => {
        const override = optimizedMap[item.id];
        if (!override) return item;
        const merged = { ...item };

        if (editName && override.name) {
          merged.name = override.name;
        }

        if (editIcon && override.icon) {
          merged.icon = override.icon;
        }

        if (override.reason) {
          merged.reason = override.reason;
        }

        return merged;
      }),
    [treeData, optimizedMap, editName, editIcon],
  );

  const handleToggle = (id: string) => {
    if (disabled) return;
    const nextSet = new Set(selectedSet);

    if (nextSet.has(id)) {
      nextSet.delete(id);
    } else {
      nextSet.add(id);
    }

    onSelectedIdsChange && onSelectedIdsChange(Array.from(nextSet));
  };

  const visibleTreeData = useMemo(() => {
    const result = [];
    const stack: { level: number; expanded: boolean }[] = [];

    for (const item of mergedTreeData) {
      while (stack.length && stack[stack.length - 1]!.level >= item.level) {
        stack.pop();
      }

      if (stack.some(s => !s.expanded)) {
        continue;
      }

      result.push(item);
      if (item.isGroup) {
        stack.push({
          level: item.level,
          expanded: expandedIds.has(item.id),
        });
      }
    }

    return result;
  }, [mergedTreeData, expandedIds]);

  const handleToggleExpand = (id: string) => {
    if (disabled) return;
    setExpandedIds(prev => {
      const next = new Set(prev);

      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }

      return next;
    });
  };

  const appHasReason = !!optimizedMap.app?.reason;

  return (
    <TreeWrap>
      <div className="treeRow isAppRow" onClick={() => appHasReason && handleToggle('app')}>
        <div className="rowLeft">
          {appHasReason ? (
            <Checkbox checked={selectedSet.has('app')} disabled={disabled} />
          ) : (
            <span className="checkboxPlaceholder" />
          )}
          <div className="treeNodeMain">
            <div className="iconWrap" style={{ backgroundColor: appInfo!.iconColor }}>
              <SvgIcon
                url={
                  editIcon && optimizedMap.app?.icon
                    ? buildCustomIconUrl(
                        appHasReason ? buildIconFileNameByStyle(optimizedMap.app.icon, isLine) : optimizedMap.app.icon,
                      )
                    : appInfo!.iconUrl
                }
                fill="var(--color-white)"
              />
            </div>
            <div className="rowName">{editName && optimizedMap.app?.name ? optimizedMap.app.name : appInfo!.name}</div>
          </div>
        </div>
        <div className="rowRight">
          {optimizedMap.app?.reason && (
            <Tooltip title={optimizedMap.app.reason} placement="top">
              <Icon icon="auto_one_star" className="autoStarIcon" />
            </Tooltip>
          )}
        </div>
      </div>
      {visibleTreeData.map(item => {
        const hasReason = !!item.reason;
        return (
          <div key={item.id} className="treeRow" onClick={() => hasReason && handleToggle(item.id)}>
            <div className="rowLeft">
              {hasReason ? (
                <Checkbox checked={selectedSet.has(item.id)} disabled={disabled} />
              ) : (
                <span className="checkboxPlaceholder" />
              )}
              <div className="treeNodeMain" style={{ paddingLeft: item.level * 16 }}>
                {item.isGroup ? (
                  <span
                    className="arrowIcon"
                    onClick={e => {
                      e.stopPropagation();
                      handleToggleExpand(item.id);
                    }}
                  >
                    <Icon icon={expandedIds.has(item.id) ? 'arrow-down' : 'arrow-right-tip'} />
                  </span>
                ) : (
                  <span className="arrowPlaceholder" />
                )}
                {!!(item.icon || item.iconUrl) && (
                  <div className="iconWrap">
                    <SvgIcon
                      url={
                        item.icon
                          ? buildCustomIconUrl(hasReason ? buildIconFileNameByStyle(item.icon, isLine) : item.icon)
                          : item.iconUrl
                      }
                      fill="var(--color-text-secondary)"
                    />
                  </div>
                )}
                <div className="rowName">{item.name}</div>
              </div>
            </div>
            <div className="rowRight">
              {item.reason && (
                <Tooltip title={item.reason} placement="top">
                  <Icon icon="auto_one_star" className="autoStarIcon" />
                </Tooltip>
              )}
            </div>
          </div>
        );
      })}
    </TreeWrap>
  );
}
