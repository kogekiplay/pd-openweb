import React, { useState } from 'react';
import cx from 'classnames';
import _ from 'lodash';
import { arrayOf, bool, shape, string } from 'prop-types';
import { navigateTo } from 'router/navigateTo';
import styled from 'styled-components';
import { Dialog, Icon, ScrollView, SortableList } from 'ming-ui';
import type { SortableRenderItemOptions } from 'ming-ui/components/SortableList';
import homeAppAjax from 'src/api/homeApp';
import { FlexCenter, VerticalMiddle } from 'worksheet/components/Basics';
import { hasPermission } from 'src/components/checkPermission';
import { PERMISSION_ENUM } from 'src/pages/Admin/enum';
import AppTrash from 'src/pages/worksheet/common/Trash/AppTrash';
import { getPathWithoutSubPath } from 'src/utils/common';
import { VersionProductType } from 'src/utils/enum';
import { getFeatureStatus } from 'src/utils/project';
import EditGroup from './EditGroup';
import GroupItem from './GroupItem';
import GroupsSkeleton from './GroupsSkeleton';

const Con = styled.div`
  width: 238px;
  padding-top: var(--space-6);
  display: flex;
  flex-direction: column;
  transition: width 0.2s;
  .header {
    justify-content: space-between;
    font-weight: 500;
    margin-right: -12px;
  }
  .title {
    font-size: var(--font-2xl);
  }
  .upgradeIcon {
    color: var(--color-yellow-dark);
    font-size: var(--font-lg);
    margin-left: 6px;
  }
  &:not(.isFolded) {
    overflow: hidden;
  }
  &.isFolded {
    width: 0px;
  }
`;

const PaddingCon = styled.div`
  width: 238px;
  padding: 0px 38px;
  .groupItem {
    padding: 0 14px;
  }
`;

const GroupsCon = styled.div`
  flex: 1;
  overflow: hidden;
`;
const BaseBtnCon = styled(FlexCenter)`
  cursor: pointer;
  width: 32px;
  height: 32px;
  border-radius: var(--radius-circle);
  z-index: 2;
  &:hover {
    background: var(--color-background-hover);
  }
`;

function getSortType(type: string) {
  return { star: 1, project: 2, personal: 3 }[type];
}

type AppGroup = { id: string; groupType: number; name: string; icon?: string; isMarked?: boolean };
type GroupsProps = {
  loading?: boolean | undefined;
  activeGroupId?: string | undefined;
  projectId?: string | undefined;
  markedGroup: AppGroup[];
  groups?: AppGroup[] | undefined;
  activeGroup?: Partial<AppGroup> | undefined;
  actions: {
    loadAppAndGroups: (data: any) => void;
    loadOwnedApps: (data: any) => void;
    deleteGroup: (data: any) => void;
    markGroup: (data: any) => void;
    updateGroupSorts: (data: any, type: string) => void;
    addGroup: (data: any) => void;
    editGroup: (data: any) => void;
    dispatch: (...args: any[]) => void;
  };
  dashboardColor?: React.ComponentProps<typeof GroupItem>['dashboardColor'] | string | undefined;
  projectGroupsLang?: any[] | undefined;
  myPermissions?: Parameters<typeof hasPermission>[0];
  [key: string]: any;
};

export default function Groups(props: GroupsProps) {
  const {
    loading,
    activeGroupId,
    projectId,
    markedGroup,
    activeGroup,
    groups = [],
    actions,
    dashboardColor,
    projectGroupsLang = [],
    myPermissions = [],
  } = props;
  const [sorts, setSorts] = useState<Record<string, string[]>>({});
  const [isFolded, setIsFolded] = useState(localStorage.getItem('homeGroupsIsFolded') === '1');
  const [editingGroupId, setIsEditingGroupId] = useState<string>();
  const [addGroupVisible, setAddGroupVisible] = useState<boolean | undefined>();
  const [trashVisible, setTrashVisible] = useState<boolean | undefined>();
  const editingGroup = (_.find(groups, { id: editingGroupId }) as AppGroup | undefined);
  const list = [
    { name: _l('星标'), type: 'star', groups: markedGroup },
    { name: _l('个人'), type: 'personal', groups: groups.filter(g => g.groupType === 0) },
    { name: _l('组织'), type: 'project', groups: groups.filter(g => g.groupType === 1) },
  ].map(listItem => ({
    ...listItem,
    groups: _.sortBy(listItem.groups, g => (sorts[listItem.type] || []).indexOf(g.id)),
  }));
  const featureType = getFeatureStatus(projectId, VersionProductType.recycle);
  const hasManageAppAuth = hasPermission(myPermissions, PERMISSION_ENUM.APP_RESOURCE_SERVICE);
  const isAllActive = getPathWithoutSubPath(location.pathname) === '/app/my';

  const staticGroupList = [
    {
      key: 'all',
      fontIcon: 'grid_view',
      name: _l('全部'),
      to: '/app/my',
      active: isAllActive,
      className: 'mTop10',
      onClick: () => {
        actions.loadAppAndGroups({ projectId, noGroupsLoading: true });
        navigateTo('/app/my');
      },
    },
    {
      key: 'myApps',
      fontIcon: 'person',
      name: _l('我拥有的'),
      to: '/app/my/owned',
      active: !isAllActive && !activeGroupId,
      onClick: () => {
        actions.loadOwnedApps({ projectId });
        navigateTo('/app/my/owned');
      },
    },
    {
      key: 'recycle',
      fontIcon: 'knowledge-recycle',
      name: _l('回收站'),
      onClick: () => setTrashVisible(true),
    },
  ];

  const expandBtn = (
    <BaseBtnCon
      className={isFolded ? 'mLeft24' : ''}
      onClick={() => {
        setIsFolded(!isFolded);
        safeLocalStorageSetItem('homeGroupsIsFolded', !isFolded ? '1' : '');
      }}
    >
      <Icon icon={!isFolded ? 'menu_left' : 'menu'} className="expandIcon Right Hand Font20 textSecondary" />
    </BaseBtnCon>
  );

  if (loading && !isFolded) {
    return (
      <Con>
        <PaddingCon>
          <GroupsSkeleton />
        </PaddingCon>
      </Con>
    );
  }

  const renderItem = ({
    item,
    listItem,
    dragging,
  }: SortableRenderItemOptions<(typeof list)[number]['groups'][number]> & { listItem: (typeof list)[number] }) => {
    const { id, name, isMarked, groupType } = item;

    const onDelete = (deleteId: string, groupType: number) => {
      Dialog.confirm({
        title: _l('删除分组"%0"', name),
        description: _l('仅删除分组，分组下的应用不会被删除'),
        buttonType: 'danger',
        onOk: () => {
          actions.deleteGroup({
            id: deleteId,
            groupType,
            projectId,
            cb: (err: unknown) => {
              if (!err) {
                if (activeGroupId === deleteId) {
                  navigateTo('/app/my', false, true);
                  actions.loadAppAndGroups({ projectId, noGroupsLoading: true });
                }

                alert(_l('删除分组成功'));
              } else {
                alert(_l('删除分组失败'), 3);
              }
            },
          });
        },
      });
    };

    const onMark = (markedId: string) => {
      actions.markGroup({
        id: markedId,
        isMarked: !isMarked,
        groupType,
        projectId,
      });
    };

    return (
      <GroupItem
        {...(props as GroupsProps & Pick<React.ComponentProps<typeof GroupItem>, 'dashboardColor'>)}
        {...item}
        className="groupItemWrap"
        name={_.get(projectGroupsLang, `${id}.data[0].value`) || name}
        hasManageAppAuth={hasManageAppAuth}
        itemType={listItem.type}
        isDragging={dragging}
        onEdit={setIsEditingGroupId}
        onDelete={onDelete}
        onMark={onMark}
      />
    );
  };

  return (
    <Con className={cx('appCenterGroups', { isFolded })}>
      {trashVisible && (
        <AppTrash
          isHomePage
          projectId={projectId}
          onCancel={() => setTrashVisible(false)}
          onRestore={() => {
            actions.loadAppAndGroups(
              Object.assign(
                {
                  projectId,
                  noGroupsLoading: true,
                },
                activeGroup
                  ? {
                      activeGroupType: activeGroup.groupType,
                      activeGroupId: activeGroup.id,
                    }
                  : {},
              ),
            );
          }}
        />
      )}
      {isFolded && expandBtn}
      {!isFolded && (
        <React.Fragment>
          <PaddingCon>
            <VerticalMiddle className="header">
              <span className="title">{_l('应用')}</span>
              {expandBtn}
            </VerticalMiddle>

            {staticGroupList.map((group, index) =>
              group.key === 'recycle' && !featureType ? null : (
                <GroupItem key={index} dashboardColor={dashboardColor as React.ComponentProps<typeof GroupItem>['dashboardColor']} itemType="static" {..._.omit(group, 'key')} />
              ),
            )}

            <VerticalMiddle className="header mTop20">
              <span className="Font15">{_l('分组')}</span>
              <BaseBtnCon className="mRight5" onClick={() => setAddGroupVisible(true)}>
                <Icon icon="add" className="Font24 textTertiary Hand" />
              </BaseBtnCon>
            </VerticalMiddle>
          </PaddingCon>
          <GroupsCon>
            <ScrollView className="h100">
              <PaddingCon className="pBottom25">
                {list
                  .filter(listItem => listItem.groups && listItem.groups.length)
                  .map((listItem, i) => (
                    <div key={i} className="mTop20">
                      <div className="title textTertiary Font12 mBottom6">{listItem.name}</div>
                      {listItem.groups && !!listItem.groups.length && (
                        <SortableList
                          items={listItem.groups}
                          itemKey="id"
                          itemClassName="groupItem"
                          helperClass="groupItemHelperClass"
                          renderItem={itemProps => renderItem({ ...itemProps, listItem })}
                          onSortEnd={newItems => {
                            setSorts(oldSorts => ({ ...oldSorts, [listItem.type]: newItems.map(g => g.id) }));
                            homeAppAjax.editGroupSort({
                              projectId,
                              ids: newItems.map(g => g.id),
                              sortType: getSortType(listItem.type),
                            });
                            if (listItem.type !== 'personal') {
                              actions.updateGroupSorts(newItems, listItem.type);
                            }
                          }}
                        />
                      )}
                    </div>
                  ))}
              </PaddingCon>
            </ScrollView>
          </GroupsCon>
        </React.Fragment>
      )}
      {(editingGroupId || addGroupVisible) && (
        <EditGroup
          {...(props as any)}
          hasManageAppAuth={hasManageAppAuth}
          projectId={projectId}
          {...(editingGroup
            ? {
                name: editingGroup.name,
                icon: editingGroup.icon,
                groupType: editingGroup!.groupType,
              }
            : {})}
          type={addGroupVisible ? 'add' : 'edit'}
          projectGroupsLan={projectGroupsLang}
          editingGroupId={editingGroupId}
          onChange={({ name, icon, groupType, langData = [] }: { name: string | undefined; icon: string; groupType: number; langData?: unknown[] }) => {
            if (addGroupVisible) {
              actions.addGroup({
                projectId,
                name,
                icon,
                groupType,
                langData,
                cb: (status: number) => {
                  if (status === 1) {
                    setAddGroupVisible(false);
                    alert(_l('新建分组成功'));
                  } else {
                    alert(
                      {
                        2: _l('新建分组失败，分组名重复'),
                        3: _l('新建分组失败，分组超上限'),
                        4: _l('新建分组失败，无权限操作'),
                      }[String(status)] || _l('新建分组失败'),
                      3,
                    );
                  }
                },
              });
            } else {
              actions.editGroup({
                id: editingGroupId,
                projectId,
                name,
                icon,
                groupType,
                cb: (status: number) => {
                  if (status === 1) {
                    setIsEditingGroupId(undefined);
                    alert(_l('更新成功'));
                    if (activeGroupId && groupType !== editingGroup!.groupType) {
                      navigateTo(`/app/my/group/${projectId}/${groupType}/${editingGroupId}`);
                    }
                  } else {
                    alert(
                      {
                        2: _l('更新分组失败，分组名重复'),
                        3: _l('更新分组失败，分组超上限'),
                        4: _l('更新分组失败，无权限操作'),
                      }[String(status)] || _l('更新分组失败'),
                      3,
                    );
                  }
                },
              });
            }
          }}
          onCancel={() => {
            setAddGroupVisible(false);
            setIsEditingGroupId(undefined);
          }}
        />
      )}
    </Con>
  );
}

Groups.propTypes = {
  loading: bool,
  activeGroupId: string,
  projectId: string,
  currentProject: shape({}),
  activeGroup: shape({}),
  groups: arrayOf(shape({})),
};
