import { Fragment, useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import cx from 'classnames';
import _ from 'lodash';
import { string } from 'prop-types';
import styled from 'styled-components';
import { Dialog, Icon, LoadDiv, ScrollView, SvgIcon, UserHead } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import appManagementAjax from 'src/api/appManagement';
import AppSettingHeader from 'src/pages/AppSettings/components/AppSettingHeader';
import { dateConvertToUserZone } from 'src/utils/project';

const Content = styled.div`
  height: calc(100% - 53px);
  min-height: 0;
`;

const TableRow = styled.div`
  display: flex;
  align-items: center;
  height: 60px;
  border-bottom: 1px solid var(--color-border-primary);
  padding: 0 var(--space-3);
  .operateIcon {
    opacity: 0;
  }
  &:hover {
    background: var(--color-background-secondary);
    .operateIcon {
      opacity: 1;
    }
  }
`;

const TableHeaderCon = styled.div``;

const TableHeader = styled(TableRow)`
  padding: 0 142px 0 var(--space-3);
  height: 40px;
  &:hover {
    background: inherit;
  }
`;

const TableBody = styled(ScrollView)`
  height: calc(100% - 60px) !important;
  overflow-y: auto;
`;
const TableBodyPadding = styled.div`
  height: 100%;
`;

const Cell = styled.div`
  display: flex;
  align-items: center;
`;

const EmptyCon = styled.div`
  display: flex;
  justify-content: center;
  align-items: center;
  flex-direction: column;
  height: calc(100% - 60px) !important;
  .emptyIcon {
    display: flex;
    justify-content: center;
    align-items: center;
    width: 130px;
    height: 130px;
    border-radius: 50%;
    background: var(--color-background-secondary);
    .icon {
      color: var(--color-text-disabled);
      font-size: 66px;
    }
  }
`;

const columns = [
  {
    name: _l('应用项名称'),
    flex: true,
  },
  {
    name: _l('类型'),
    width: 140,
  },
  {
    name: _l('删除者'),
    width: 150,
  },
  {
    name: _l('删除时间'),
    width: 140,
  },
];

type AppItem = HapApi.MD.Web.Ajax.ResultModel.AppItemRecovery.GetAppItemRecoveryListResponse;
type TrashScope = { projectId?: string | undefined; appId?: string | undefined };
type TrashQuery = TrashScope & { keyword: string; nextPage: number; pending: boolean; exhausted: boolean };

export default function AppItemTrash({ appId, projectId }: TrashScope) {
  const cache = useRef(new Set<string | undefined>());
  const activeQuery = useRef<TrashQuery | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [appItems, setAppItems] = useState<AppItem[]>([]);
  const [keyword, setKeyword] = useState('');

  const load = useCallback((query: TrashQuery) => {
    if (activeQuery.current !== query || query.pending || query.exhausted) return;

    const pageIndex = query.nextPage;
    query.pending = true;
    setLoading(true);
    setLoadError(false);
    appManagementAjax
      .getAppItemRecoveryList({
        keyword: query.keyword,
        pageIndex,
        pageSize: 14,
        projectId: query.projectId,
        appId: query.appId,
      })
      .then(
        items => {
          if (activeQuery.current !== query) return;

          query.nextPage = pageIndex + 1;
          query.exhausted = items.length === 0;
          query.pending = false;
          setAppItems(oldItems => {
            const result = pageIndex === 1 ? [] : [...oldItems];
            const seen = new Set(result.map(item => item.id));
            for (const item of items) {
              if (item.id === undefined || !seen.has(item.id)) {
                result.push(item);
                seen.add(item.id);
              }
            }
            return result;
          });
          setLoading(false);
        },
        () => {
          if (activeQuery.current !== query) return;
          query.pending = false;
          setLoading(false);
          setLoadError(true);
        },
      );
  }, []);

  useLayoutEffect(() => {
    const query: TrashQuery = { appId, projectId, keyword, nextPage: 1, pending: false, exhausted: false };
    activeQuery.current = query;
    setAppItems([]);
    load(query);
    return () => {
      activeQuery.current = null;
    };
  }, [appId, projectId, keyword, load]);

  const handleSearch = useMemo(() => _.debounce((value: string) => setKeyword(value || ''), 500), [appId, projectId]);
  useLayoutEffect(() => () => handleSearch.cancel(), [handleSearch]);

  function onScrollEnd() {
    if (activeQuery.current) load(activeQuery.current);
  }

  const data = appItems.map(appItem => [
    [
      <SvgIcon
        key={'0'}
        url={
          (appItem.iconUrl || '').startsWith('http')
            ? appItem.iconUrl
            : `${md.global.FileStoreConfig.pubHost}/customIcon/${appItem.iconUrl}.svg`
        }
        fill="var(--color-primary)"
        size={34}
        className="InlineBlock"
      />,
      <span key={'1'} className="mLeft20 ellipsis" style={{ maxWidth: 250 }}>
        {appItem.name}
      </span>,
    ],
    <span key={'1'} className="ellipsis">
      {appItem.type === 0 ? _l('工作表') : appItem.type === 1 ? _l('自定义页面') : _l('对话机器人')}
    </span>,
    [
      <UserHead
        key={'0'}
        projectId={projectId}
        className="cellUserHead"
        user={{
          userHead: _.get(appItem, 'deletePerson.avatar'),
          accountId: _.get(appItem, 'deletePerson.accountId'),
        }}
        appId={appId}
        size={24}
      />,
      <span key={'1'} className="mLeft8 ellipsis">
        {_.get(appItem, 'deletePerson.fullname') || _.get(appItem, 'deletePerson.fullName')}
      </span>,
    ],
    <span key={'3'} className="textTertiary">
      {createTimeSpan(dateConvertToUserZone(appItem.deleteTime))}
    </span>,
  ]);

  function onRestore(appItem: AppItem | undefined) {
    if (!appItem || cache.current.has(appItem.id)) return;
    const scope = activeQuery.current;
    cache.current.add(appItem.id);

    appManagementAjax
      .appItemRecovery({
        id: appItem.id,
        projectId,
        appId,
      })
      .then(isSuccess => {
        if (isSuccess) {
          if (
            scope &&
            activeQuery.current?.appId === scope.appId &&
            activeQuery.current?.projectId === scope.projectId
          ) {
            setAppItems(items => items.filter(t => t.id !== appItem.id));
          }
          alert(_l('恢复成功'));
          if (_.isFunction(window.__worksheetLeftReLoad)) {
            window.__worksheetLeftReLoad();
          }
        } else {
          throw new Error();
        }
      })
      .catch(() => {
        alert(_l('恢复失败'), 3);
      })
      .finally(() => cache.current.delete(appItem.id));
  }

  function onDelete(needDeleteItem: AppItem | undefined) {
    if (!needDeleteItem) return;
    const scope = activeQuery.current;
    Dialog.confirm({
      title: (
        <span style={{ color: 'var(--color-error-text)' }}>
          {_l('将彻底删除工作表"%0"', needDeleteItem.name || '')}
        </span>
      ),
      buttonType: 'danger',
      description: _l('彻底删除该数据后，将无法恢复。'),
      okText: _l('彻底删除'),
      onOk: () => {
        appManagementAjax
          .removeWorkSheetForApp({
            appId,
            projectId,
            appSectionId: needDeleteItem.appSectionId,
            workSheetId: needDeleteItem.id,
            type: needDeleteItem.type,
            isPermanentlyDelete: true,
          })
          .then(isSuccess => {
            if (isSuccess) {
              if (
                scope &&
                activeQuery.current?.appId === scope.appId &&
                activeQuery.current?.projectId === scope.projectId
              ) {
                setAppItems(items => items.filter(t => t.id !== needDeleteItem.id));
              }
              alert(_l('彻底删除成功'));
            } else {
              throw new Error();
            }
          })
          .catch(() => {
            alert(_l('彻底删除失败'), 3);
          });
      },
    });
  }

  return (
    <Fragment>
      <AppSettingHeader
        title={_l('回收站（应用项）')}
        description={_l('可恢复%0天内删除的应用项', md.global.SysSettings.appItemRecycleDays)}
        showSearch={true}
        handleSearch={handleSearch}
      />
      {loading && !data.length && <LoadDiv className="mTop80" />}
      {loadError && (
        <button type="button" onClick={onScrollEnd}>
          {_l('加载失败，点击重试')}
        </button>
      )}
      {!loading && !loadError && !data.length && (
        <EmptyCon>
          <div className="emptyIcon">
            <Icon icon="recycle" />
          </div>
          <div className="Font17 textTertiary mTop16">
            {keyword ? _l('没有找到符合条件的结果') : _l('回收站暂无内容')}
          </div>
        </EmptyCon>
      )}
      {!!data.length && (
        <Content>
          {!!data.length && (
            <TableHeaderCon>
              <TableHeader>
                {columns.map((c, i) => (
                  <Cell
                    key={i}
                    className={cx('Font14 textSecondary', { flex: c.flex })}
                    style={{
                      width: c.width,
                    }}
                  >
                    {c.name}
                  </Cell>
                ))}
              </TableHeader>
            </TableHeaderCon>
          )}
          <TableBody onScrollEnd={onScrollEnd}>
            <TableBodyPadding>
              {!!data.length &&
                data.map((cells, rowKey) => (
                  <TableRow key={appItems[rowKey]?.id ?? rowKey}>
                    {columns.map((c, cellIndex) => (
                      <Cell
                        key={cellIndex}
                        className={c.flex ? 'flex' : ''}
                        style={{
                          width: c.width,
                        }}
                      >
                        {cells[cellIndex]}
                      </Cell>
                    ))}
                    <Tooltip title={_l('恢复')} placement="bottom">
                      <span className="mLeft40 mRight25">
                        <Icon
                          icon="restart"
                          className="operateIcon Font14 textTertiary Hand"
                          onClick={() => onRestore(appItems[rowKey])}
                        />
                      </span>
                    </Tooltip>
                    <Tooltip title={_l('彻底删除')} placement="bottom">
                      <span className="mRight35">
                        <Icon
                          icon="trash"
                          className="operateIcon Font16 textTertiary Hand"
                          onClick={() => onDelete(appItems[rowKey])}
                        />
                      </span>
                    </Tooltip>
                  </TableRow>
                ))}
              {loading && !!data.length && <LoadDiv className="mTop20" />}
            </TableBodyPadding>
          </TableBody>
        </Content>
      )}
    </Fragment>
  );
}

AppItemTrash.propTypes = {
  appId: string,
  projectId: string,
};
