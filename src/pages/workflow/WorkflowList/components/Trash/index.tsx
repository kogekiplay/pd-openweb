import React, { useEffect, useRef } from 'react';
import { useSetState } from 'react-use';
import cx from 'classnames';
import _ from 'lodash';
import styled from 'styled-components';
import { DeleteReconfirm, Dialog, Icon, LoadDiv, ScrollView, UserHead } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import processAjax from 'src/pages/workflow/api/processVersion';
import Search from 'src/pages/workflow/components/Search';
import { START_APP_TYPE, TYPES } from 'src/pages/workflow/WorkflowList/utils/index.js';
import './index.less';

const WrapHeader = styled.div`
  height: 53px;
  padding: 0 68px 0 26px;
  .trashSearch {
    .icon {
      top: 8px;
    }
    input {
      width: 184px;
      height: 30px;
      background: var(--color-background-secondary);
      border-radius: var(--radius-pill);
    }
  }
`;
const Wrap = styled.div`
  height: 600px;
  .table {
    border-top: 1px solid var(--color-border-primary);
    .nameWrapTr {
      min-width: 260px !important;
      max-width: 260px;
    }
    .iconWrap {
      width: 36px;
      min-width: 36px;
      height: 36px;
      border-radius: var(--radius-sm);
      display: flex;
      align-items: center;
      justify-content: center;
      .icon {
        font-size: var(--font-3xl);
        color: var(--color-white);
      }
    }
    .optionWrapTr {
      max-width: 100px;
      text-align: right;
      padding-right: 10px;
    }
    .nullData {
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
    }
    font-weight: 400;
    .trashHeader {
      padding: 10px;
      border-bottom: 1px solid var(--color-border-primary);
    }
    .trashLi {
      padding: 15px 10px;
      border-bottom: 1px solid var(--color-border-secondary);
      background: var(--color-background-primary);
      .icon-reply1,
      .icon-trash {
        color: var(--color-text-tertiary);
        cursor: pointer;
        opacity: 0;
        font-size: var(--font-2xl);
      }
      &:hover {
        background: var(--color-background-secondary);
        .icon-reply1,
        .icon-trash {
          opacity: 1;
        }
        .icon-reply1 {
          &:hover {
            color: var(--color-primary);
          }
        }
        .icon-trash {
          &:hover {
            color: var(--color-error);
          }
        }
      }
    }
  }
`;

//回收站
export default function TrashDialog(props: any) {
  const [{ loading, pageSize, list }, setState] = useSetState<{ loading: boolean; pageSize: number; list: any[]; data?: any }>({
    loading: true,
    pageSize: 30,
    list: [] as any[],
  });
  const cache = useRef<{ pgIndex: number; keyWords?: string; isMore?: boolean }>({ pgIndex: 1 });
  useEffect(() => {
    fetchList();
  }, []);
  const fetchList = () => {
    cache.current.pgIndex = 1;
    cache.current.keyWords = '';
    cache.current.isMore = true;
    getList();
  };

  const getList = () => {
    if (
      (cache.current.pgIndex > 1 && ((loading && cache.current.isMore) || !cache.current.isMore)) ||
      !cache.current.isMore
    ) {
      return;
    }

    setState({ loading: true });
    processAjax
      .list({
        processListType: 100,
        keyWords: cache.current.keyWords,
        pageIndex: cache.current.pgIndex,
        pageSize,
        relationId: props.appId,
      })
      .then(res => {
        const processList = (res[0] || {}).processList || [];
        setState({
          list: cache.current.pgIndex > 1 ? list.concat(processList) : processList,
          data: res[0],
          loading: false,
        });
        cache.current.isMore = (processList || []).length >= pageSize;
      });
  };

  const reply = (processId: any, processListType: any) => {
    processAjax
      .restoreProcess({
        processId,
      })
      .then(res => {
        if (res) {
          alert(_l('恢复成功'));
          fetchList();
          props.onChange(processListType);
        } else {
          alert(_l('恢复失败'), 2);
        }
      });
  };

  const removeProcess = (processId: any) => {
    processAjax.removeProcess({ processId }).then(res => {
      if (res) {
        alert(_l('彻底删除成功'));
        fetchList();
      } else {
        alert(_l('彻底删除失败'), 2);
      }
    });
  };

  const columns = [
    {
      id: 'name',
      className: 'nameWrapTr',
      name: _l('流程名称'),
      render: (data: any) => {
        return (
          <div className="flexRow flex alignItemsCenter overflowHidden">
            <div
              className={cx('iconWrap')}
              style={{
                backgroundColor: ((START_APP_TYPE as Record<string | number, { iconName?: string; iconColor?: string }>)[data.child ? 'subprocess' : data.startAppType] || {}).iconColor,
              }}
            >
              <Icon icon={((START_APP_TYPE as Record<string | number, { iconName?: string; iconColor?: string }>)[data.child ? 'subprocess' : data.startAppType] || {}).iconName} />
            </div>
            <div className="flex name mLeft10 mRight24 overflowHidden">
              <div className="ellipsis Font14" title={data.name}>
                {data.name}
              </div>
            </div>
          </div>
        );
      },
    },
    {
      id: 'type',
      name: _l('类型'),
      sorter: true,
      render: (data: any) => {
        return (
          <div className="ellipsis Font14">
            {(TYPES.find(o => o.value === String(data.processListType)) || {}).text}
          </div>
        );
      },
    },
    {
      id: 'dataFrom',
      name: _l('数据源'),
      render: (data: any) => {
        return data.appName;
      },
    },
    {
      id: 'ownerAccount',
      name: _l('删除者'),
      render: (data: any) => {
        return (
          <div className="flexRow alignItemsCenter">
            <UserHead
              projectId={props.projectId}
              size={28}
              user={{ userHead: _.get(data, 'ownerAccount.avatar'), accountId: _.get(data, 'ownerAccount.accountId') }}
            />
            <div className="mLeft12 ellipsis flex mRight20">{_.get(data, 'ownerAccount.fullName')}</div>
          </div>
        );
      },
    },
    {
      id: 'operateTime',
      name: _l('删除时间'),
      sorter: true,
      render: (data: any) => {
        return data.lastModifiedDate;
      },
    },
    {
      id: 'option',
      className: 'optionWrapTr',
      name: '',
      render: (data: any) => {
        return (
          <div className="flex">
            <Tooltip title={_l('恢复')} placement="bottom">
              <Icon
                icon="reply1"
                onClick={() => {
                  reply(data.id, data.processListType);
                }}
              />
            </Tooltip>
            <Tooltip title={_l('彻底删除')} placement="bottom">
              <Icon
                icon="trash"
                className="mLeft25"
                onClick={() => {
                  DeleteReconfirm({
                    title: _l('将彻底删除工作流“%0”', data.name),
                    description: _l('彻底删除该数据后，将无法恢复。'),
                    data: [{ text: _l('我确定执行此操作'), value: true }],
                    okText: _l('彻底删除'),
                    onOk: () => {
                      removeProcess(data.id);
                    },
                  });
                }}
              />
            </Tooltip>
          </div>
        );
      },
    },
  ];

  const renderList = (item: any) => {
    return (
      <div className="flexRow trashLi alignItemsCenter">
        {columns.map((o, index) => {
          return (
            <div key={index} className={cx('flex minWidth0', o.className)}>
              {o.render(item)}
            </div>
          );
        })}
      </div>
    );
  };

  const renderHeader = () => {
    return (
      <div className="flexRow trashHeader alignItemsCenter">
        {columns.map((o, index) => {
          return (
            <div key={index} className={cx('flex', o.className)}>
              {o.id !== 'option' ? o.name : ''}
            </div>
          );
        })}
      </div>
    );
  };

  const renderCon = () => {
    return (
      <React.Fragment>
        {renderHeader()}
        <ScrollView
          className="flex"
          onScrollEnd={() => {
            if (loading) {
              return;
            }

            cache.current.pgIndex = cache.current.pgIndex + 1;
            getList();
          }}
        >
          {list.map(item => renderList(item))}
          {loading && cache.current.pgIndex > 1 && <LoadDiv />}
        </ScrollView>
      </React.Fragment>
    );
  };

  const handleSearch = (keyWords: any) => {
    cache.current.pgIndex = 1;
    cache.current.keyWords = keyWords;
    cache.current.isMore = true;
    getList();
  };

  const onSearch = _.debounce(keywords => handleSearch(keywords), 500);

  return (
    <Dialog
      className="workflowTrashDialog"
      width="1000"
      headerClass="pAll0"
      visible={true}
      title={null}
      footer={null}
      onCancel={props.onCancel}
    >
      <Wrap className="flexColumn">
        <WrapHeader className="flexRow alignItemsCenter">
          <div className="Font17 flex">
            {_l('回收站')}（ {_l('工作流')}）
            <span className="textSecondary Font13 mLeft10">{_l('可恢复60天内删除的工作流')}</span>
          </div>
          <Search
            className="trashSearch"
            placeholder={_l('工作流名称')}
            value={cache.current.keyWords!}
            handleChange={onSearch}
          />
        </WrapHeader>
        <div className="table flex flexColumn pLeft20 pRight20 pTop10 pBottom10 overflowHidden">
          {loading && cache.current.pgIndex <= 1 ? (
            <LoadDiv />
          ) : list.length <= 0 ? (
            <div className="nullData TxtCenter flex">
              <div className="emptyIcon">
                <Icon icon="recycle" />
              </div>
              <p className="TxtCenter textSecondary Font17 mTop10">
                {cache.current.keyWords ? _l('没有找到符合条件的结果') : _l('回收站暂无内容')}
              </p>
            </div>
          ) : (
            renderCon()
          )}
        </div>
      </Wrap>
    </Dialog>
  );
}
