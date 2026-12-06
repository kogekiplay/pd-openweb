import { useEffect } from 'react';
import { useSetState } from 'react-use';
import { Drawer } from 'antd';
import cx from 'classnames';
import _ from 'lodash';
import styled from 'styled-components';
import { Checkbox, Dialog, Dropdown, Icon, Input } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import ExternalPortalApi from 'src/api/externalPortal.js';
import ShareUrl from 'worksheet/components/ShareUrl';
import { LOGIN_WAY, REJISTER_WAY } from 'src/pages/Role/config.js';
import { getTranslateInfo } from 'src/utils/app';

const Wrap = styled.div`
  overflow: hidden;
  .header {
    padding: var(--space-6) var(--space-6) 0;
    display: flex;
    & > span {
      flex: 1;
      font-size: 17px;
      font-weight: 500;
    }
  }
  .setBtn {
    padding: 5px var(--space-5);
    background: var(--color-primary-solid);
    border-radius: var(--radius-sm) var(--radius-sm) var(--radius-sm) var(--radius-sm);
    color: var(--color-on-primary) !important;
  }
  .customUrlCon {
    padding: 0 var(--space-6) 0;
    overflow: auto;
  }
  .nameCon {
    width: 104px;
    height: 36px;
    line-height: 36px;
    padding: 0 var(--space-3);
    background-color: var(--color-background-disabled);
    border-radius: var(--radius-sm);
  }
  .numCon {
    width: 20px;
    position: relative;
    text-align: center;
    height: 36px;
    .text,
    .icon {
      position: absolute;
      line-height: 36px;
      left: 50%;
      transform: translate(-50%, 0);
    }
    .icon {
      color: var(--color-text-tertiary);
      &:hover {
        color: var(--color-error);
      }
      opacity: 0;
    }
    .text {
      opacity: 1;
    }
    &:hover {
      .text {
        opacity: 0;
      }
      .icon {
        opacity: 1;
      }
    }
  }
  .linkCon {
    &:hover {
      .numCon {
        .text {
          opacity: 0;
        }
        .icon {
          opacity: 1;
        }
      }
    }
  }
`;

const WrapDetail = styled.div`
  .nameInput {
    height: 36px;
    line-height: 36px;
    border-radius: var(--radius-sm);
    border: 1px solid var(--color-border-primary);
    padding: 0 var(--space-3);
    &:focus {
      border: 1px solid var(--color-primary);
    }
  }
  .setCheckbox {
    width: 130px;
  }
`;

const CustomUrlSet = styled.div`
  border-radius: var(--radius-xs);
  height: 36px;
  line-height: 36px;
  background-color: var(--color-background-disabled);
  color: var(--color-text-title);
  font-size: var(--font-md);
  padding: 0 10px;
  cursor: pointer;
  padding: 0;
  width: 36px;
  color: var(--color-text-secondary);
  font-size: var(--font-xl);
  text-align: center;
  margin-left: 6px;
  background: var(--color-background-primary);
  border: 1px solid var(--color-border-primary);
  &:hover {
    border-color: var(--color-primary);
    color: var(--color-primary-text);
  }
`;

interface PortalAddress {
  ext: string;
  name?: string;
  roleId?: string | undefined;
  registerMode: Record<string, boolean>;
  loginMode: Record<string, boolean>;
}

interface PortalRole {
  roleId: string;
  name: string;
  isDefault?: boolean;
}

interface PortalUrlProps {
  show?: boolean | undefined;
  closeSet: () => void;
  appId: string;
  baseSetResult?: { addressExt?: PortalAddress[]; portalUrl?: string };
  roleList: PortalRole[];
  onChange: (addressExt: string) => void;
}

function Setting(props: PortalUrlProps) {
  const { show, closeSet, appId } = props;
  const [{ customLink, editData, list, roleList }, setState] = useSetState({
    customLink: '',
    editData: null as PortalAddress | null,
    list: _.get(props, 'baseSetResult.addressExt') || [],
    roleList: props.roleList || [],
  });
  useEffect(() => {
    setState({ roleList: props.roleList, list: _.get(props, 'baseSetResult.addressExt') || [] });
  }, [props]);
  const initUrl = () => {
    ExternalPortalApi.initAddressExt({ appId, customLink }).then(res => {
      const roleInfo = roleList.find(o => o.isDefault) || ({} as Partial<PortalRole>);
      setState({
        editData: {
          ext: res.ext,
          roleId: roleInfo.roleId,
          registerMode: {
            phone: true,
            email: true,
          },
          loginMode: {
            phone: true,
            weChat: true,
            password: true,
          },
        },
      });
    });
  };

  const onSave = (addressExt: PortalAddress[]) => {
    ExternalPortalApi.editCustomAddressExt({
      appId,
      addressExt,
    }).then(res => {
      if (res.resultEnum === 1) {
        props.onChange(res.addressExt);
        alert(_l('保存成功'));
      } else {
        alert(_l('保存失败，请稍后再试'), 3);
      }
    });
  };

  return (
    <Drawer
      size={640}
      onClose={() => closeSet()}
      zIndex={999}
      mask={true}
      rootClassName=""
      placement="right"
      open={show!}

      closable={false}
      styles={{ body: { padding: 0 } }}
    >
      {show ? (
        <Wrap className={'flexColumn h100 Relative'}>
          <div className="header">
            <span className="Bold">{_l('生成地址')}</span>
            <Icon
              icon="close"
              className="Right LineHeight25 textTertiary Hand Font22 hoverColorPrimary"
              onClick={() => {
                closeSet();
              }}
            />
          </div>
          <div className="textSecondary Font13 mTop10 pLeft24 pRight24">
            {_l('外部门户通过配置注册方式、登录方式、角色可生成多个链接，实现外部用户个性化登录。')}
          </div>
          <div className="pLeft24 pRight24">
            <span
              className="setBtn Hand hoverBgColorPrimaryDark mTop20 InlineBlock"
              onClick={() => {
                initUrl();
              }}
            >
              {_l('生成地址')}
            </span>
          </div>
          <div className="flex customUrlCon mTop18">
            {list.map((o, i) => {
              return (
                <div className="flexRow mTop6 alignItemsCenter linkCon" key={o.ext}>
                  <span className="numCon InlineBlock ellipsis WordBreak">
                    <span className="text">{i + 1}</span>
                    <Icon
                      type="trash"
                      className="Hand Font18 delete"
                      onClick={() => {
                        Dialog.confirm({
                          buttonType: 'danger',
                          title: <div className="Red"> {_l('你确认删除？')} </div>,
                          description: _l('删除后，用户不能通过该地址访问'),
                          onOk: () => {
                            const newList = list.filter(a => a.ext !== o.ext);
                            onSave(newList);
                          },
                        });
                      }}
                    />
                  </span>
                  <span className="nameCon ellipsis WordBreak mLeft10">{o.name}</span>
                  <ShareUrl
                    className="mainShareUrl mLeft6 flex"
                    theme="light"
                    url={`${_.get(props, 'baseSetResult.portalUrl')}/${o.ext}`}
                    copyTip={_l('复制')}
                  />
                  <Tooltip placement="bottom" title={_l('设置')}>
                    <CustomUrlSet
                      className="customUrlSet mLeft6"
                      onClick={() => {
                        setState({
                          editData: _.cloneDeep(o),
                        });
                      }}
                    >
                      <Icon type="settings" className="Hand" />
                    </CustomUrlSet>
                  </Tooltip>
                </div>
              );
            })}
          </div>
        </Wrap>
      ) : null}
      {!!editData && (
        <Dialog
          width={640}
          visible={!!editData}
          title={_l('链接设置')}
          key={Math.random().toString()}
          description={_l('此处配置的注册登录方式需遵循基础设置的配置范围，如超出范围则链接无效')}
          onCancel={() => {
            setState({
              editData: null,
            });
          }}
          onOk={() => {
            if (!(editData.name || '').trim()) {
              alert(_l('名称不能为空'), 3);
              $('.nameInput').focus();
              return;
            }

            if (!editData.roleId || !roleList.find(o => o.roleId === editData.roleId)) {
              alert(_l('请选择有效的默认角色'), 3);
              return;
            }

            if (
              !_.get(editData, 'loginMode.phone') &&
              !_.get(editData, 'loginMode.weChat') &&
              !_.get(editData, 'loginMode.password')
            ) {
              alert(_l('至少选择一种登录方式'), 3);
              return;
            }

            if (!_.get(editData, 'registerMode.phone') && !_.get(editData, 'registerMode.email')) {
              alert(_l('至少选择一种注册方式'), 3);
              return;
            }

            const isNew = !list.find(o => o.ext === editData.ext);
            const newList = isNew
              ? list.concat(editData)
              : list.map(o => {
                  if (o.ext === editData.ext) {
                    return editData;
                  }

                  return o;
                });
            onSave(newList);
            setState({
              editData: null,
            });
          }}
        >
          <WrapDetail className={''}>
            <h6 className="Font13 textPrimary Bold mBottom0">{_l('名称')}</h6>
            <Input
              type="text"
              className="mTop6 w100 nameInput"
              placeholder={_l('请输入')}
              defaultValue={editData.name!}
              onBlur={e => {
                setState({
                  editData: { ...editData, name: e.target.value },
                });
              }}
            />
            <h6 className={cx('Font13 textPrimary Bold mBottom0 mTop32')}>{_l('注册方式')}</h6>
            <div className="">
              {REJISTER_WAY.map((o, index) => {
                return (
                  <Checkbox
                    key={index}
                    className="mTop16 InlineBlock mRight60 setCheckbox"
                    text={o.txt}
                    checked={editData.registerMode[o.key]!}
                    onClick={() => {
                      editData.registerMode[o.key]! = !editData.registerMode[o.key]!;
                      setState({
                        editData: editData,
                      });
                    }}
                  />
                );
              })}
            </div>
            <h6 className={cx('Font13 textPrimary Bold mBottom0 mTop32')}>{_l('登录方式')}</h6>
            <div className="">
              {LOGIN_WAY.map((o, index) => {
                if (o.key === 'weChat' && md.global.SysSettings.hideWeixin) return undefined;

                return (
                  <Checkbox
                    key={index}
                    className="mTop16 InlineBlock mRight60 setCheckbox"
                    text={o.txt}
                    checked={editData.loginMode[o.key]!}
                    onClick={() => {
                      editData.loginMode[o.key]! = !editData.loginMode[o.key]!;
                      setState({
                        editData: editData,
                      });
                    }}
                  />
                );
              })}
            </div>
            <h6 className={cx('Font13 textPrimary Bold mBottom0 mTop32')}>{_l('默认角色')}</h6>
            <Dropdown
              data={roleList.map(o => {
                return { text: getTranslateInfo(appId, null, o.roleId).name || o.name, value: o.roleId };
              })}
              border
              isAppendToBody
              className="mTop6 w100"
              value={editData.roleId}
              onChange={value => {
                setState({
                  editData: { ...editData, roleId: value as string },
                });
              }}
              {...(!roleList.find(o => o.roleId === editData.roleId)
                ? { renderError: () => <span className="Red">{_l('该角色已删除')}</span> }
                : {})}
            />
          </WrapDetail>
        </Dialog>
      )}
    </Drawer>
  );
}

export default Setting;
