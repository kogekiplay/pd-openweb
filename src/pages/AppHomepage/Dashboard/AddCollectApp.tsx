import React, { useEffect, useRef, useState } from 'react';
import { useSetState } from 'react-use';
import _ from 'lodash';
import styled from 'styled-components';
import { Checkbox, Dialog, FunctionWrap, Icon } from 'ming-ui';
import homeAppAjax from 'src/api/homeApp';
import AppIconTile from 'src/components/AppIconTile';
import { getFilterApps } from '../AppCenter/utils';

const ContentWrapper = styled.div`
  height: 100%;
  display: flex;
  flex-direction: column;
  .appSearchInput {
    display: flex;
    position: relative;
    height: 36px;
    margin-top: var(--space-2);

    input {
      flex: 1;
      border: none;
      border-radius: var(--radius-pill);
      background-color: var(--color-background-secondary);
      padding: 0 18px 0 40px;
      &:hover {
        background-color: var(--color-background-hover);
      }
      &:focus {
        background-color: var(--color-background-primary);
        box-shadow: var(--shadow-sm);
      }
    }
    .searchIcon {
      position: absolute;
      top: 10px;
      left: 18px;
    }
    .searchClear {
      display: flex;
      justify-content: center;
      align-items: center;
      position: absolute;
      right: 3px;
      top: 3px;
      width: 30px;
      height: 30px;
      border-radius: 50%;
      cursor: pointer;
      &:hover {
        background: var(--color-background-hover);
      }
    }
  }
  .emptyText {
    flex: 1;
    display: flex;
    justify-content: center;
    align-items: center;
    color: var(--color-text-secondary);
    font-size: 15px;
  }
  .appList {
    flex: 1;
    margin-top: var(--space-4);
    overflow: auto;
  }
`;

const Item = styled.div`
  display: flex;
  align-items: center;
  padding: var(--space-2);
  border-radius: var(--radius-sm);
  cursor: pointer;
  .expandIcon {
    font-size: 10px;
    margin-right: var(--space-2);
    color: var(--color-text-tertiary);
    cursor: pointer;
    &:hover {
      color: var(--color-primary);
    }
  }
  .ming.Checkbox {
    min-width: 18px;
    .Checkbox-box {
      margin: 0 !important;
    }
  }

  .appIcon {
    margin: 0 10px;
    flex-shrink: 0;
  }
  .itemIcon {
    flex-shrink: 0;
  }
  &.isItem {
    padding-left: 48px;
    line-height: 16px;
  }
  &:hover {
    background: var(--color-background-hover);
  }
`;

interface MarkedApp {
  id: string;
  type?: number | undefined;
  itemId?: string | undefined;
  itemName?: string | undefined;
  itemUrl?: string | undefined;
}
interface AppChoice {
  id: string;
  name?: string | undefined;
  enName?: string | undefined;
  icon?: string | undefined;
  iconUrl?: string | undefined;
  iconColor?: string | undefined;
}
interface AppItemChoice {
  workSheetId: string;
  workSheetName?: string | undefined;
  iconUrl?: string | undefined;
  type: number;
  isMarked?: boolean | undefined;
}
interface MarkChange extends Omit<MarkedApp, 'id'> {
  appId: string;
  isMark: boolean;
}
interface AddCollectProps {
  onClose?: (() => void) | undefined;
  onMarkApps: (params: { items: MarkChange[]; projectId: string }) => void;
  apps?: AppChoice[] | undefined;
  markedApps?: MarkedApp[] | undefined;
  appLang?: { key: string; value: string }[] | undefined;
  projectId?: string | undefined;
}
function AddCollectApp(props: AddCollectProps) {
  const { onClose, apps = [], markedApps = [], onMarkApps, appLang, projectId } = props as AddCollectProps & { projectId: string };
  const searchRef = useRef<HTMLInputElement>(null);
  const [keywords, setKeywords] = useState('');
  const [expandIds, setExpandIds] = useState<string[]>([]);
  const [items, setItems] = useSetState<Record<string, AppItemChoice[]>>({});
  const [selectedItems, setSelectItems] = useState<MarkChange[]>([]);

  useEffect(() => {
    setSelectItems(
      markedApps.map(item => ({
        appId: item.id,
        isMark: true,
        ..._.pick(item, ['type', 'itemId', 'itemName', 'itemUrl']),
      })),
    );
  }, []);

  const fetchItemList = (appId: string) => {
    homeAppAjax.getAppItems({ appId }).then(res => {
      if (res) {
        const markedItems = res.filter(item => item.isMarked);
        setItems({ [appId]: res as AppItemChoice[] });
        setSelectItems(
          selectedItems.concat(
            markedItems.map(item => {
              return {
                appId,
                isMark: true,
                type: item.type === 0 ? 2 : item.type,
                itemId: item.workSheetId,
                itemName: item.workSheetName,
                itemUrl: item.iconUrl,
              };
            }),
          ),
        );
      }
    });
  };

  const onAddMarkedApps = () => {
    const addedItems = _.differenceWith(selectedItems, markedApps, (s, m) =>
      s.type ? s.itemId === m.itemId : s.appId === m.id && s.itemId === m.itemId,
    );
    const delItems = _.differenceWith(markedApps, selectedItems, (m, s) =>
      m.type ? s.itemId === m.itemId : s.appId === m.id && s.itemId === m.itemId,
    ).map(item => ({ appId: item.id, itemId: item.itemId, type: item.type, isMark: false }));

    if (!addedItems.length && !delItems.length) {
      return;
    }

    onMarkApps({ items: addedItems.concat(delItems), projectId });
  };

  const renderAppList = () => {
    const appList = getFilterApps(apps, keywords);

    if (!appList.length) {
      return keywords ? (
        <div className="emptyText">{_l('无搜索结果')}</div>
      ) : (
        <div className="emptyText">{_l('没有可选择的应用')}</div>
      );
    }

    return (
      <div className="appList">
        {appList.map((app, index: number) => {
          const isExpand = _.includes(expandIds, app.id);
          const isAppChecked = !!_.find(selectedItems, item => item.appId === app.id && !item.type);
          const appName = _.get(_.find(appLang, { key: app.id }), 'value') || app.name;
          return (
            <React.Fragment key={index}>
              <Item
                key={index}
                onClick={() => {
                  const newSelected = isAppChecked
                    ? selectedItems.filter(i => !!i.type || i.appId !== app.id)
                    : selectedItems.concat({ appId: app.id, type: 0, isMark: true });
                  setSelectItems(newSelected);
                }}
              >
                <Icon
                  icon={isExpand ? 'arrow-down' : 'arrow-right-tip'}
                  className="expandIcon"
                  onClick={e => {
                    e.stopPropagation();
                    const newIds = isExpand ? expandIds.filter(item => item !== app.id) : expandIds.concat(app.id);
                    setExpandIds(newIds);
                    !items[app.id] && fetchItemList(app.id);
                  }}
                />
                <Checkbox checked={isAppChecked} />
                <AppIconTile
                  className="appIcon"
                  icon={app.icon}
                  iconUrl={app.iconUrl}
                  iconColor={app.iconColor}
                  size={28}
                  iconSize={16}
                  radiusToken="sm"
                  variant="app"
                />
                <div className="overflow_ellipsis">{appName}</div>
              </Item>
              {isExpand &&
                (items[app.id] || []).map((item, index) => {
                  const isItemChecked = !!_.find(selectedItems, i => i.itemId === item.workSheetId);
                  const itemType = item.type === 0 ? 2 : item.type; // 转换类型--0传2(工作表),1传1(自定义页面)
                  const workSheetName =
                    _.get(_.find(appLang, { key: item.workSheetId }), 'value') || item.workSheetName;
                  return (
                    <Item
                      key={index}
                      className="isItem"
                      onClick={() => {
                        const newSelected = isItemChecked
                          ? selectedItems.filter(i => i.itemId !== item.workSheetId)
                          : selectedItems.concat({
                              appId: app.id,
                              isMark: true,
                              type: itemType,
                              itemId: item.workSheetId,
                              itemName: item.workSheetName,
                              itemUrl: item.iconUrl,
                            });
                        setSelectItems(newSelected);
                      }}
                    >
                      <Checkbox className="mRight10" checked={isItemChecked} />
                      <AppIconTile
                        className="itemIcon"
                        iconUrl={item.iconUrl}
                        iconColor={app.iconColor}
                        size={24}
                        iconSize={14}
                        radiusToken="sm"
                        variant="item"
                      />
                      <div className="overflow_ellipsis mLeft8">{workSheetName}</div>
                    </Item>
                  );
                })}
            </React.Fragment>
          );
        })}
      </div>
    );
  };

  return (
    <Dialog
      visible={true}
      type="fixed"
      width={480}
      title={_l('添加')}
      okText={_l('确认')}
      onOk={() => {
        onAddMarkedApps();
        onClose!();
      }}
      onCancel={onClose}
    >
      <ContentWrapper>
        <div className="appSearchInput">
          <Icon icon="search" className="searchIcon Font16 textSecondary" />
          <input
            name="dashboardAddCollectApp"
            autoComplete="off"
            type="text"
            autoFocus
            value={keywords}
            onChange={e => setKeywords(e.target.value.trim())}
            ref={searchRef}
            placeholder={_l('搜索应用名称')}
          />
          {keywords && (
            <div
              className="searchClear"
              onClick={() => {
                searchRef.current!.value = '';
                setKeywords('');
              }}
            >
              <Icon type="cancel" className="textTertiary Font16" />
            </div>
          )}
        </div>

        {renderAppList()}
      </ContentWrapper>
    </Dialog>
  );
}

export default (props: AddCollectProps) => FunctionWrap(AddCollectApp, { ...props });
