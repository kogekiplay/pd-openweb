import { Fragment, useState } from 'react';
import { connect } from 'react-redux';
import { bindActionCreators } from 'redux';
import { Dropdown, Menu, Popover } from 'antd';
import copy from 'copy-to-clipboard';
import _ from 'lodash';
import styled from 'styled-components';
import { Icon, RichText } from 'ming-ui';
import DeleteConfirm from 'ming-ui/components/DeleteReconfirm';
import appManagementApi from 'src/api/appManagement';
import SheetDesc from 'worksheet/common/SheetDesc';
import selectIconDialog from 'worksheet/components/selectIconDialog';
import * as actions from 'worksheet/redux/actions/sheetList';
import { getAppSectionRef } from 'src/pages/PageHeader/AppPkgHeader/LeftAppGroup';
import type { RootState } from 'src/redux/types';

const MenuWrap = styled(Menu)`
  .ant-dropdown-menu-item,
  .ant-dropdown-menu-submenu-title {
    padding: 7px var(--space-3);
  }
  .danger {
    color: var(--color-error-text) !important;
  }
`;

type Props = {
  base: RootState['sheet']['base'];
  appPkg: RootState['appPkg'];
  data: { name: string; chatbotId: string; parentGroupId?: string; icon?: string };
  children?: import('react').ReactNode;
  isCharge?: boolean | undefined;
  isLand?: boolean | undefined;
  desc?: string | undefined;
  onChangeDesc: (value: string) => void;
  deleteSheet: typeof actions.deleteSheet;
  updateSheetListAppItem: typeof actions.updateSheetListAppItem;
};

const MoreMenu = (props: Props) => {
  const { base, data, appPkg, isCharge, isLand } = props;
  const { desc, onChangeDesc } = props;
  const [editIntroVisible, setEditIntroVisible] = useState(false);
  const [descIsEditing, setDescIsEditing] = useState(false);
  const [popupVisible, setPopupVisible] = useState(false);
  const { groupId } = base;
  const { id: appId, projectId, isLock } = appPkg;

  const handleDelete = () => {
    setPopupVisible(false);
    DeleteConfirm({
      style: { width: '560px' },
      title: <span className="Bold">{_l('删除对话机器人 “%0”', data.name)}</span>,
      description: (
        <div>
          <span style={{ color: 'var(--color-text-title)', fontWeight: 'bold' }}>
            {_l('注意：对话机器人下所有配置和数据将被删除。')}
          </span>
          {_l('请务必确认所有应用成员都不再需要此对话机器人后，再执行此操作。')}
        </div>
      ),
      data: [{ text: _l('我确认删除对话机器人和所有数据'), value: 1 }],
      onOk: () => {
        const { currentPcNaviStyle } = appPkg;
        const param = {
          type: 1,
          appId,
          projectId,
          groupId,
          worksheetId: data.chatbotId,
          parentGroupId: data.parentGroupId,
        } as Parameters<typeof actions.deleteSheet>[0];

        if ([1, 3].includes(currentPcNaviStyle!)) {
          const singleRef = getAppSectionRef(groupId!);
          singleRef.dispatch(actions.deleteSheet(param));
        } else {
          props.deleteSheet(param);
        }
      },
    });
  };

  const handleSaveDesc = (value: string) => {
    appManagementApi
      .updateChatBotDesc({
        appId,
        id: data.chatbotId,
        desc: value,
      })
      .then(data => {
        if (data) {
          alert(_l('保存成功'));
          onChangeDesc(value);
        }
      });
  };

  return (
    <Fragment>
      {desc && (
        <Popover
          arrow={{ pointAtCenter: true }}
          title={null}
          zIndex={2000}
          placement="bottomLeft"
          classNames={{ root: 'sheetDescPopoverOverlay' }}
          content={
            <div className="popoverContent" style={{ maxHeight: document.body.clientHeight / 2 }}>
              <RichText data={desc || ''} disabled={true} />
            </div>
          }
        >
          <Icon
            icon="info"
            className="Font20 textTertiary pointer mRight6"
            onClick={() => {
              if (isLand) return;
              setDescIsEditing(false);
              setEditIntroVisible(true);
            }}
          />
        </Popover>
      )}
      {!isLand && (
        <Dropdown
          trigger={['click']}
          open={popupVisible}
          onOpenChange={value => setPopupVisible(value)}
          popupRender={() => (
            <MenuWrap style={{ width: 200 }}>
              <Menu.Item
                key="edit"
                onClick={() => {
                  setPopupVisible(false);
                  selectIconDialog({
                    isActive: true,
                    style: { top: 50 },
                    projectId: projectId,
                    appId: appId,
                    groupId: groupId,
                    workSheetId: data.chatbotId,
                    appItem: data,
                    name: data.name,
                    icon: data.icon,
                    updateSheetListAppItem: props.updateSheetListAppItem,
                  });
                }}
              >
                <div className="flexRow valignWrapper">
                  <Icon icon="edit" className="Font18 mLeft5 mRight10 textTertiary" />
                  <div>{_l('修改名称和图标')}</div>
                </div>
              </Menu.Item>
              <Menu.Item
                key="info"
                onClick={() => {
                  setEditIntroVisible(true);
                  setPopupVisible(false);
                }}
              >
                <div className="flexRow valignWrapper">
                  <Icon icon="info" className="Font18 mLeft5 mRight10 textTertiary" />
                  <div>{_l('说明')}</div>
                </div>
              </Menu.Item>
              {isCharge && data.chatbotId && (
                <Menu.Item
                  key="copyId"
                  onClick={async () => {
                    setPopupVisible(false);
                    const copied = await copy(data.chatbotId).catch(() => false);
                    alert(copied ? _l('复制成功') : _l('复制失败'), copied ? 1 : 2);
                  }}
                >
                  <div className="flexRow valignWrapper">
                    <Icon icon="ID" className="Font18 mLeft5 mRight10 textTertiary" />
                    <div>{_l('复制 ID')}</div>
                  </div>
                </Menu.Item>
              )}
              {!isLock && (
                <Fragment>
                  <Menu.Divider />
                  <Menu.Item key="delete" className="danger" onClick={handleDelete}>
                    <div className="flexRow valignWrapper">
                      <Icon icon="delete2" className="Font18 mLeft5 mRight10" />
                      <div>{_l('删除')}</div>
                    </div>
                  </Menu.Item>
                </Fragment>
              )}
            </MenuWrap>
          )}
        >
          {props.children}
        </Dropdown>
      )}
      <SheetDesc
        title={_l('对话机器人说明')}
        permissionType={appPkg.permissionType}
        cacheKey="chatbotIntroDescription"
        visible={editIntroVisible}
        desc={desc}
        isEditing={descIsEditing}
        setDescIsEditing={setDescIsEditing}
        onClose={() => {
          setEditIntroVisible(false);
        }}
        onSave={(value: string) => {
          handleSaveDesc(value);
          setEditIntroVisible(false);
        }}
      />
    </Fragment>
  );
};

export default connect(
  (state: RootState) => ({
    base: state.sheet.base,
  }),
  dispatch => bindActionCreators({ ..._.pick(actions, ['deleteSheet', 'updateSheetListAppItem']) }, dispatch),
)(MoreMenu);
