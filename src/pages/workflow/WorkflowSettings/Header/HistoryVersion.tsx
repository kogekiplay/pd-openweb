import { Fragment, useEffect, useState } from 'react';
import Trigger from '@rc-component/trigger';
import cx from 'classnames';
import _ from 'lodash';
import moment from 'moment';
import styled from 'styled-components';
import { Dialog, Icon, LoadDiv, MenuItem, ScrollView, UserHead } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import process from '../../api/process';
import { pathCompletion } from 'src/utils/common';

const HistoryBox = styled.span`
  border-bottom: 1px dashed var(--color-text-secondary);
  cursor: pointer;
`;

const HistoryListBox = styled.div`
  padding: var(--space-3) 0px;
  width: 440px;
  display: flex;
  background: var(--color-background-card);
  border-radius: var(--radius-sm);
  box-shadow: var(--shadow-xl);
  left: 12px;
  top: 67px;
  bottom: 12px;
  position: fixed;

  header {
    padding: 0 var(--space-3);
    height: 24px;
    margin-left: 9px;
  }

  .historyLine {
    background: var(--color-border-secondary);
    height: 1px;
    margin-top: var(--space-2);
    margin-bottom: var(--space-2);
  }

  .red {
    &:hover {
      color: var(--color-error-text) !important;
    }
  }
`;

const HistoryListCon = styled.div`
  padding: 0 var(--space-3);
`;

const ListItem = styled.div`
  min-height: 68px;
  padding: 0 9px;
  border-radius: var(--radius-md);
  margin-bottom: var(--space-2);
  &:not(.disabled):hover {
    background: var(--color-background-hover);
    .icon-more_horiz {
      visibility: visible;
    }
  }
  .historyListAvatar {
    width: 36px;
    height: 36px;
    border: 1px solid var(--color-border-secondary);
    color: var(--color-white);
    border-radius: 50%;
    font-size: var(--font-2xl);
    display: flex;
    align-items: center;
    justify-content: center;
    &.edit {
      background: var(--color-warning-solid);
      border-color: var(--color-warning-solid);
    }
  }
  .historyListTag {
    border-radius: var(--radius-pill);
    padding: 2px 9px;
    font-size: var(--font-xs);
    color: var(--color-white);
    &.blue {
      background: var(--color-primary);
    }
    &.black {
      background: var(--color-background-inverse);
      border: 1px solid var(--color-border-primary);
    }
  }
  .icon-more_horiz:not(.active) {
    visibility: hidden;
  }
`;

const MenuBox = styled.div`
  min-width: 180px;
  padding: 5px 0;
  border-radius: var(--radius-sm);
  background: var(--color-background-card);
  box-shadow: var(--shadow-lg);
`;

const openPublishVersion = (id: ApiPayload, isIntegration: ApiPayload, isPlugin: ApiPayload) => {
  location.href = pathCompletion(
    isIntegration ? `/integrationApi/${id}` : isPlugin ? `/workflowplugin/${id}` : `/workflowedit/${id}`,
  );
};

type HistoryEntry = {
  id: string;
  date: string;
  index: number;
  versionName?: string | undefined;
  publishVersion?: number | undefined;
  active?: boolean | undefined;
  publisher: { avatar?: string | undefined; accountId?: string | undefined };
};

export const restoreVision = ({ id, date, index, versionName, currentFlowId, isIntegration, isPlugin }: { id?: ApiPayload; date?: ApiPayload; index?: ApiPayload; versionName?: ApiPayload; currentFlowId?: ApiPayload; isIntegration?: boolean; isPlugin?: boolean }) => {
  const isCurrent = id === currentFlowId;

  Dialog.confirm({
    title: isCurrent
      ? _l('删除更改')
      : _l('恢复到历史版本：%0', versionName ? versionName : `${moment(date).format('YYYYMMDD')}.${index}`),
    description: isCurrent
      ? _l('删除当前编辑中的草稿和所有更新，此操作无法撤回')
      : _l('将以当前的版本创建草稿。您当前正在编辑中的草稿和所有更新将会被删除，此操作无法撤回'),
    okText: isCurrent ? _l('确定删除') : _l('确定'),
    buttonType: isCurrent ? 'danger' : 'primary',
    onOk: () => {
      process.goBack({ processId: id }, { isIntegration }).then(() => {
        openPublishVersion(currentFlowId, isIntegration, isPlugin);
      });
    },
  });
};

export default ({ flowInfo, isPlugin, customBtn, wrapClassName, isIntegration = false, popupClassName }: { flowInfo?: ApiPayload; isPlugin?: boolean; customBtn?: ApiPayload; wrapClassName?: ApiPayload; isIntegration?: boolean; popupClassName?: ApiPayload }) => {
  const { enabled, companyId } = flowInfo;
  const [visible, setVisible] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isMore, setIsMore] = useState(false);
  const [pageIndex, setPageIndex] = useState(1);
  const [list, setList] = useState<HistoryEntry[]>([]);
  const [selectId, setSelectId] = useState('');
  let isFirstLoad = true;
  const getList = _.debounce(pageIndex => {
    // 加载更多
    if (pageIndex > 1 && ((isLoading && isMore) || !isMore)) {
      return;
    }

    setIsLoading(true);

    process.getHistory({ processId: flowInfo.id, pageIndex, pageSize: 20 }, { isIntegration }).then(result => {
      setIsLoading(false);
      setIsMore(result.length >= 20);
      setPageIndex(pageIndex);
      setList(pageIndex === 1 ? result : list.concat(result));
      isFirstLoad = false;
    });
  }, 200);

  const updateVersionName = ({ id, date, index, versionName }: { index?: number; [key: string]: any }) => {
    setSelectId('');

    Dialog.confirm({
      className: 'processNodeBox',
      title: _l('设置版本名称：%0', `${moment(date).format('YYYYMMDD')}.${index}`),
      description: (
        <div>
          <div>{_l('版本名称')}</div>
          <input
            autoFocus
            type="text"
            id="processVersionName"
            className="processNodeAlias mTop10"
            maxLength={30}
            placeholder={_l('请输入')}
            defaultValue={versionName}
          />
        </div>
      ),
      onOk: () => {
        const name = (document.getElementById('processVersionName') as HTMLInputElement).value.trim();

        process.updateProcess({ companyId, processId: id, versionName: name }, { isIntegration }).then(() => {
          setList(
            list.map(o => {
              if (o.id === id) {
                o.versionName = name;
              }

              return o;
            }),
          );
        });
      },
    });
  };

  const renderItem = (item: { publisher?: ApiPayload; publishVersion?: ApiPayload; versionName?: ApiPayload; date?: ApiPayload; index?: ApiPayload; active?: ApiPayload; id?: ApiPayload }, index: number) => {
    return (
      <ListItem key={index} className="flexRow alignItemsCenter">
        <div className="historyListAvatar mRight15">
          <UserHead
            projectId={companyId}
            user={{ userHead: item.publisher.avatar, accountId: item.publisher.accountId }}
            size={34}
          />
        </div>
        <div className="flexColumn justifyContentCenter mRight15 flex minWidth0">
          <div className="flexRow alignItemsCenter">
            {item.publishVersion && <span className="historyListTag black mRight10 bold">V{item.publishVersion}</span>}
            {index === 0 && enabled && !item.publishVersion && (
              <span className="historyListTag blue mRight10 bold">{_l('运行中')}</span>
            )}
            <div className="bold Font14 ellipsis flex">
              {item.versionName ? item.versionName : `${moment(item.date).format('YYYYMMDD')}.${item.index}`}
            </div>
          </div>
          <div className="Font12 mTop5">
            {item.publishVersion && item.active && (
              <Fragment>
                <span className="colorPrimary">{_l('组织使用中')}</span>
                <span className="mLeft5 mRight5">|</span>
              </Fragment>
            )}
            <span className="textSecondary WordBreak">
              <span className="ellipsis mRight3 InlineBlock" style={{ maxWidth: 150 }}>
                {item.publisher.fullName}
              </span>
              {_l('发布于 %0', createTimeSpan(item.date))}
            </span>
          </div>
        </div>
        <div className="flexRow alignItemsCenter justifyContentCenter">
          <Trigger
            popupVisible={selectId === item.id}
            onPopupVisibleChange={visible => {
              setSelectId(visible ? item.id : '');
            }}
            popupClassName={popupClassName}
            action={['click']}
            mouseEnterDelay={0.1}
            popupAlign={{ points: ['tl', 'bl'], offset: [0, 0], overflow: { adjustX: 1, adjustY: 2 } }}
            popup={
              <MenuBox>
                <MenuItem onClick={() => openPublishVersion(item.id, isIntegration, isPlugin)}>{_l('查看')}</MenuItem>
                <MenuItem onClick={() => updateVersionName(item)}>{_l('重命名版本')}</MenuItem>
                <MenuItem
                  onClick={() => {
                    restoreVision({ ...item, currentFlowId: flowInfo.id, isIntegration });
                    setSelectId('');
                  }}
                >
                  {_l('恢复到此版本')}
                </MenuItem>
              </MenuBox>
            }
          >
            <Icon
              icon="more_horiz"
              className={cx('Font16 textSecondary hoverColorPrimary pointer', { active: item.id === selectId })}
            />
          </Trigger>
        </div>
      </ListItem>
    );
  };

  useEffect(() => {
    visible && getList(1);
  }, [visible, flowInfo.publishStatus]);

  return (
    <Fragment>
      {customBtn ? (
        <div onClick={() => setVisible(true)}>{customBtn()}</div>
      ) : (
        <Tooltip title={_l('查看历史版本')}>
          <HistoryBox className="hoverColorPrimary hoverBorderColorPrimary" onClick={() => setVisible(true)}>
            {_l('版本%26016')}
          </HistoryBox>
        </Tooltip>
      )}

      {visible && (
        <HistoryListBox className={cx('flexColumn', wrapClassName)}>
          <header className="Font16 bold flexRow alignItemsCenter mBottom12">
            <div className="flex">{_l('版本%26016')}</div>
            <Icon
              icon="delete"
              className="textSecondary hoverColorPrimary pointer Font20"
              onClick={() => setVisible(false)}
            />
          </header>
          <ScrollView className="flex" onScrollEnd={() => isMore && !isLoading && getList(pageIndex + 1)}>
            <HistoryListCon>
              {flowInfo.publishStatus === 1 && flowInfo.enabled && !!list.length && (
                <Fragment>
                  <ListItem className="flexRow alignItemsCenter disabled">
                    <div className="historyListAvatar mRight15 edit">
                      <Icon icon="sp_edit_white" />
                    </div>
                    <div className="flexColumn justifyContentCenter flex">
                      <div className="flexRow alignItemsCenter">
                        <div className="bold Font14">{_l('编辑中…')}</div>
                      </div>
                      <div className="Font12 mTop5">
                        <span className="textSecondary">{_l('更新于 %0', createTimeSpan(list[0]!.date))}</span>
                      </div>
                    </div>
                    <div className="flexRow alignItemsCenter justifyContentCenter">
                      <Tooltip title={_l('删除更改')}>
                        <Icon
                          className="Font16 textSecondary red pointer"
                          icon="trash"
                          onClick={() => {
                            restoreVision({ ...list[0], currentFlowId: flowInfo.id, isIntegration });
                            setSelectId('');
                          }}
                        />
                      </Tooltip>
                    </div>
                  </ListItem>
                  <div className="historyLine" />
                </Fragment>
              )}

              {list
                .filter((_o, index) => !(flowInfo.publishStatus === 1 && flowInfo.enabled && index === 0))
                .map(renderItem)}

              {((isLoading && pageIndex > 1) || (!list.length && isFirstLoad)) && (
                <LoadDiv className="mTop15" size="small" />
              )}
            </HistoryListCon>
          </ScrollView>
        </HistoryListBox>
      )}
    </Fragment>
  );
};
