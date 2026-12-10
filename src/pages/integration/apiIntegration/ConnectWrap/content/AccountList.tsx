import React, { useEffect } from 'react';
import type { SyntheticEvent } from 'react';
import { useSetState } from 'react-use';
import Trigger from '@rc-component/trigger';
import _ from 'lodash';
import moment from 'moment';
import styled from 'styled-components';
import { Icon, LoadDiv } from 'ming-ui';
import Oauth2Ajax from 'src/pages/workflow/api/oauth2';
import SearchInput from 'src/pages/AppHomepage/AppCenter/components/SearchInput';
import ChangeName from 'src/pages/integration/components/ChangeName';
import { MenuItemWrap, MenuWrap, MoreOperate, RedMenuItemWrap } from '../../style';
import TokenLog from './TokenLog/index';

const Wrap = styled.div`
  .noData {
    .iconCon {
      width: 130px;
      height: 130px;
      line-height: 130px;
      background: var(--color-background-primary);
      border-radius: var(--radius-circle);
      margin: 120px auto 0;
      color: var(--color-text-tertiary);
    }
  }
  .addAccount {
    padding: var(--space-2) var(--space-6);
    background: var(--color-primary-solid);
    border-radius: var(--radius-pill);
    color: var(--color-on-primary);
    display: inline-block;
    &:hover {
      background: var(--color-primary-dark);
    }
  }
  .listCon {
    width: 1000px;
    background: var(--color-background-primary);
    margin: 30px auto;
    padding: var(--space-5);
    border-radius: var(--radius-md);
    .flex2 {
      flex: 2;
    }
    .searchCon {
      width: 200px;
      .search {
        background-color: var(--color-background-primary);
        border: 1px solid var(--color-border-secondary);
      }
    }
    .acc {
      min-width: 200px;
    }
    .option {
      max-width: 50px;
      min-width: 50px;
      opacity: 0;

      .del {
        color: var(--color-text-tertiary);
        &:hover {
          color: var(--color-error-text);
        }
      }
    }

    .headT {
      border-bottom: 1px solid var(--color-border-secondary);
      padding-bottom: var(--space-5);
      .option {
        opacity: 1;
      }
    }
    .tableTr {
      padding: var(--space-5) 0;
      border-bottom: 1px solid var(--color-border-secondary);
      &:hover {
        background: var(--color-background-hover);
      }
      &:hover .option {
        opacity: 1;
      }
    }
  }
`;

export interface OptionProps {
  refreshToken: () => void;
  onDel: () => void;
  onReName: () => void;
  onLog: () => void;
}

function Option(props: OptionProps) {
  const { refreshToken, onDel, onReName, onLog } = props;
  const [{ popupVisible }, setState] = useSetState({
    popupVisible: false,
  });

  return (
    <React.Fragment>
      <Trigger
        action={['click']}
        popupClassName="moOption"
        getPopupContainer={() => document.body}
        popupVisible={popupVisible}
        onPopupVisibleChange={popupVisible => {
          setState({ popupVisible });
        }}
        popupAlign={{
          points: ['tr', 'br'],
          offset: [0, 10],
          overflow: { adjustX: true, adjustY: true },
        }}
        popup={
          <MenuWrap>
            <MenuItemWrap
              icon={<Icon icon="knowledge-log" className="Font17 mLeft5" />}
              onClick={(e: Pick<SyntheticEvent, 'stopPropagation'>) => {
                setState({ popupVisible: false });
                onLog();
                e.stopPropagation();
              }}
            >
              {_l('查看日志')}
            </MenuItemWrap>
            <MenuItemWrap
              icon={<Icon icon="refresh" className="Font17 mLeft5" />}
              onClick={(e: Pick<SyntheticEvent, 'stopPropagation'>) => {
                setState({ popupVisible: false });
                e.stopPropagation();
                refreshToken();
              }}
            >
              {_l('刷新 token')}
            </MenuItemWrap>
            <MenuItemWrap
              icon={<Icon icon="edit" className="Font17 mLeft5" />}
              onClick={(e: Pick<SyntheticEvent, 'stopPropagation'>) => {
                e.stopPropagation();
                setState({ popupVisible: false });
                onReName();
              }}
            >
              {_l('重命名')}
            </MenuItemWrap>

            <RedMenuItemWrap
              icon={<Icon icon="trash" className="Font17 mLeft5" />}
              onClick={(e: Pick<SyntheticEvent, 'stopPropagation'>) => {
                e.stopPropagation();
                setState({ popupVisible: false });
                onDel();
              }}
            >
              {_l('删除')}
            </RedMenuItemWrap>
          </MenuWrap>
        }
      >
        <MoreOperate
          className="moreOperate mTop3"
          style={popupVisible ? { display: 'inline-block' } : {}}
          onClick={(e: Pick<SyntheticEvent, 'stopPropagation'>) => {
            e.stopPropagation();
          }}
        >
          <Icon icon="more_horiz" />
        </MoreOperate>
      </Trigger>
    </React.Fragment>
  );
}

//连接设置
type ConnectionAccount = { id?: string; name: string; status?: number; lastModifiedDate?: string; createdDate?: string };

function AccountList(props: { connectId: unknown; hasAuth?: boolean | undefined; startEventId?: string | undefined }) {
  const [{ listSearch, list, loading, refreshLoading, keywords, data, logId }, setState] = useSetState({
    listSearch: [] as ConnectionAccount[],
    list: [] as ConnectionAccount[],
    loading: true,
    refreshLoading: false,
    keywords: '',
    data: {} as Partial<ConnectionAccount>,
    logId: '',
  });
  useEffect(() => {
    if (!window.IM) return undefined;

    const socket = IM.socket;
    const handleIntegrationUpdate = (data: { id?: string } = {}) => {
      setState({
        keywords: '',
        refreshLoading: true,
      });
      getList(data.id);
    };
    socket.on('channel workflow_integration', handleIntegrationUpdate);

    return () => {
      socket.off('channel workflow_integration', handleIntegrationUpdate);
    };
  }, []);
  useEffect(() => {
    getList();
  }, [props.connectId]);

  const getList = (id?: string|undefined) => {
    Oauth2Ajax.getAllTokenList(
      {
        id: id || props.connectId,
      },
      { isIntegration: true },
    ).then(res => {
      setState({
        list: res,
        listSearch: res,
        loading: false,
        refreshLoading: false,
      });
    });
  };

  if (loading) {
    return <LoadDiv />;
  }

  const onCreate = () => {
    getOpenUrl();
  };

  //添加授权账户
  const getOpenUrl = () => {
    Oauth2Ajax.authorize(
      {
        id: props.connectId,
      },
      { isIntegration: true },
    ).then(res => {
      window.open(res.oauth2Url, '_blank', 'width=800,height=600');
    });
  };

  // 编辑名称｜删除
  const onEdit = (data: ConnectionAccount, isDel?: boolean | undefined) => {
    Oauth2Ajax.updateAccessToken(
      {
        id: data.id,
        name: data.name,
        status: isDel ? -1 : data.status,
      },
      { isIntegration: true },
    ).then(res => {
      if (res) {
        const newList = isDel ? list.filter(o => o.id !== data.id) : list.map(o => (o.id === data.id ? data : o));
        setState({
          list: newList,
          listSearch: newList.filter(o => o.name.toLocaleLowerCase().indexOf(keywords.toLocaleLowerCase()) >= 0),
        });
        if (isDel) {
          alert(_l('删除成功'));
        }
      } else {
        alert(_l('修改失败'), 2);
      }
    });
  };

  //重新授权
  const refreshAuth = (id: ApiPayload) => {
    Oauth2Ajax.refreshAuthorize(
      {
        id: id,
      },
      { isIntegration: true },
    ).then(res => {
      window.open(res.oauth2Url, '_blank', 'width=800,height=600');
    });
  };

  //刷新授权
  const refreshToken = (id: ApiPayload) => {
    Oauth2Ajax.refreshToken(
      {
        id: id,
      },
      { isIntegration: true },
    ).then(res => {
      if (res) {
        alert(_l('刷新token成功'));
      } else {
        alert(_l('刷新token失败'), 2);
      }
    });
  };

  const noDataRender = () => {
    return (
      <div className="noData TxtCenter">
        <span className="iconCon InlineBlock TxtCenter ">
          <Icon icon="account_box" className="Font64 TxtMiddle" />
        </span>
        <p className="textTertiary mTop20 mBottom0">{_l('暂无可用账户，请先完成授权')}</p>
        {!keywords && (
          <span className="addAccount Bold Hand mTop24" onClick={onCreate}>
            <Icon type="add" /> {_l('添加账户')}
          </span>
        )}
      </div>
    );
  };

  const renderCon = () => {
    return (
      <div className="listCon flexColumn">
        <div className="headCon flexRow alignItemsCenter">
          <span className="flex textPrimary Font16 Bold">{_l('已授权账户')}</span>
          <div className="searchCon">
            <SearchInput
              placeholder={_l('搜索')}
              value={keywords}
              className="search"
              onChange={v => {
                setState({
                  keywords: v,
                  listSearch: list.filter(o => o.name.toLocaleLowerCase().indexOf(v.toLocaleLowerCase()) >= 0),
                });
              }}
            />
          </div>
          <span className="addAccount Bold Hand mLeft25" onClick={onCreate}>
            <Icon type="add" /> {_l('添加账户')}
          </span>
        </div>
        <div className="flex mTop40">
          <div className="headT flexRow alignItemsCenter">
            <div className="flex2 acc pLeft10">{_l('账户名称')}</div>
            <div className="flex pLeft10">{_l('更新时间')}</div>
            <div className="flex pLeft10">{_l('添加者')}</div>
            <div className="option pLeft10">
              <Icon
                className="Font18 Hand InlineBlock textTertiary hoverColorPrimary"
                icon="refresh"
                onClick={() => {
                  setState({
                    keywords: '',
                    refreshLoading: true,
                  });
                  getList();
                }}
              />
            </div>
          </div>
          {refreshLoading ? (
            <LoadDiv className="mTop20 mBottom20" />
          ) : listSearch.length <= 0 ? (
            <p className="textTertiary mTop20 pBottom20 TxtCenter">{_l('无匹配的结果，换一个关键词试试吧')}</p>
          ) : (
            listSearch.map((o, index) => {
              return (
                <div key={index} className="tableTr flexRow alignItemsCenter">
                  <div className="flex2 acc flexRow pLeft10">
                    <span className="flex WordBreak">{o.name}</span>
                    {o.status === 0 && (
                      <span className="Red">
                        <Icon icon="info_outline" className="" /> {_l('授权失败')}
                      </span>
                    )}
                    {_.get(o, 'createdBy.accountId') === md.global.Account.accountId && (
                      <span
                        className="colorPrimary Hand mLeft25"
                        onClick={() => {
                          refreshAuth(o.id);
                        }}
                      >
                        {_l('重新授权')}
                      </span>
                    )}
                  </div>
                  <div className="flex pLeft10">
                    {moment(o.lastModifiedDate || o.createdDate).format('YYYY-MM-DD HH:mm:ss')}
                  </div>
                  <div className="flex pLeft10">{_.get(o, 'createdBy.fullName')}</div>
                  <div className="option pLeft10">
                    <Option
                      refreshToken={() => refreshToken(o.id)}
                      onReName={() => setState({ data: o })}
                      onDel={() => onEdit(o, true)}
                      onLog={() => setState({ logId: o.id! })}
                    />
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    );
  };

  return (
    <Wrap className="flexColumn">
      {list.length <= 0 ? noDataRender() : renderCon()}
      {data.id && (
        <ChangeName
          name={data.name}
          onCancel={() => {
            setState({
              data: {} as Partial<ConnectionAccount>,
            });
          }}
          onChange={(name: string) => {
            onEdit({ ...data, name });
          }}
        />
      )}
      {logId && <TokenLog logId={logId} onCancel={() => setState({ logId: '' })} />}
    </Wrap>
  );
}

export default AccountList;
