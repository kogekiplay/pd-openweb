import React, { useRef, useState } from 'react';
import Trigger from '@rc-component/trigger';
import _ from 'lodash';
import styled from 'styled-components';
import { Checkbox, Icon, MenuItem } from 'ming-ui';
import { FlexCenter, VerticalMiddle } from 'worksheet/components/Basics';
import { hasPermission } from 'src/components/checkPermission';
import { PERMISSION_ENUM } from 'src/pages/Admin/enum';

const Con = styled(MenuItem)`
  .Item-content {
    overflow: visible !important;
  }
`;
const EditPanelCon = styled.div`
  width: 240px;
  background: var(--color-background-primary);
  border-radius: var(--radius-sm);
  box-shadow: var(--shadow-lg);
  padding-top: 2px;
  .title {
    font-weight: bold;
    margin: 14px 0 var(--space-1) var(--space-5);
  }
  .groups {
    overflow-y: auto;
    max-height: 400px;
    padding-bottom: 10px;
  }
`;
const Header = styled(VerticalMiddle)`
  height: 40px;
  padding: 0 var(--space-5);
  border-bottom: 1px solid var(--color-border-secondary);
  input {
    border: none;
    margin-left: 6px;
    flex: 1;
  }
`;
const GroupItem = styled(VerticalMiddle)`
  cursor: pointer;
  padding: 0 var(--space-5);
  height: 36px;
  &:hover {
    background: var(--color-background-hover);
  }
`;

const Empty = styled(FlexCenter)`
  flex-direction: column;
  height: 140px;
  margin-bottom: -10px;
`;

type GroupOption = { id: string; name?: string; groupType?: number; [key: string]: any };
type GroupListProps = {
  groups?: GroupOption[] | undefined;
  projectId?: string | undefined;
  myPermissions?: Parameters<typeof hasPermission>[0];
  selectedGroupIds?: string[] | undefined;
  onUpdateAppBelongGroups?: (...args: any[]) => void;
  isDashboard?: boolean | undefined;
  projectGroupsLang?: any;
  [key: string]: any;
};
type EditPanelProps = GroupListProps & {
  personalGroups?: GroupOption[];
  projectGroups?: GroupOption[];
  isEmpty?: boolean;
  hasManageAppAuth?: boolean;
};

function EditPanel(props: EditPanelProps) {
  const {
    isEmpty,
    hasManageAppAuth,
    personalGroups = [],
    projectGroups = [],
    selectedGroupIds = [],
    onUpdateAppBelongGroups,
    isDashboard,
    projectGroupsLang,
  } = props;
  const [selectedIds, setSelectedIds] = useState(selectedGroupIds);
  const [keywords, setKeywords] = useState<string | undefined>();
  const filteredPersonalGroups = personalGroups.filter(
    g => !keywords || new RegExp(keywords.toLowerCase()).test((g.name || '').toLowerCase()),
  );
  const filteredProjectGroups = projectGroups.filter(
    g => !keywords || new RegExp(keywords.toLowerCase()).test((g.name || '').toLowerCase()),
  );

  function renderGroups(group: GroupOption, i: number) {
    const checked = _.includes(selectedIds, group.id);
    return (
      <GroupItem
        key={i}
        onClick={() => {
          onUpdateAppBelongGroups!({
            editingGroup: group,
            isRemove: checked,
          });
          setSelectedIds(sids => (checked ? sids.filter(id => id !== group.id) : _.uniq([...sids, group.id])));
        }}
      >
        <Checkbox checked={checked} />
        <span
          className="mLeft2 ellipsis flex"
          title={_.get(projectGroupsLang, `${group.id}.data[0].value`) || group.name}
        >
          {_.get(projectGroupsLang, `${group.id}.data[0].value`) || group.name}
        </span>
      </GroupItem>
    );
  }

  if (isEmpty) {
    return (
      <EditPanelCon>
        <Empty>
          <Icon icon="folder_off" className="Font26 textTertiary" />
          <div className="Font13 textTertiary mTop12">
            {isDashboard ? _l('无分组') : _l('无分组，可从左侧列表创建')}
          </div>
        </Empty>
      </EditPanelCon>
    );
  }

  return (
    <EditPanelCon>
      <Header className="search">
        <Icon icon="search" className="Font18 textTertiary" />
        <input
          name="editGroupMenuItem"
          autoComplete="off"
          type="text"
          placeholder={_l('搜索分组')}
          value={keywords}
          onChange={e => setKeywords(e.target.value)}
        />
      </Header>
      <div className="groups">
        {!!filteredPersonalGroups.length && (
          <React.Fragment>
            <div className="title">{_l('个人')}</div>
            {filteredPersonalGroups.map(renderGroups)}
          </React.Fragment>
        )}
        {hasManageAppAuth && !!filteredProjectGroups.length && (
          <React.Fragment>
            <div className="title">{_l('组织')}</div>
            {filteredProjectGroups.map(renderGroups)}
          </React.Fragment>
        )}
        {!filteredPersonalGroups.length && !filteredProjectGroups.length && (
          <div className="Font13 textTertiary TxtCenter mTop20 mBottom10">{_l('没有搜索结果')}</div>
        )}
      </div>
    </EditPanelCon>
  );
}

export default function EditGroupMenuItem(props: GroupListProps) {
  const { groups = [], projectId, myPermissions = [] } = props;
  const itemRef = useRef<HTMLDivElement>(null);
  const personalGroups = groups.filter(g => g.groupType === 0);
  const projectGroups = groups.filter(g => g.groupType === 1);
  const hasManageAppAuth = hasPermission(myPermissions, PERMISSION_ENUM.APP_RESOURCE_SERVICE);
  const isEmpty = !personalGroups.length && (!projectGroups.length || !hasManageAppAuth);

  return (
    <Trigger
      action={['hover']}
      popupAlign={{
        points: ['tl', 'tr'],
        offset: [2, isEmpty ? 0 : -78],
        overflow: { adjustX: true, adjustY: true },
      }}
      popup={
        <EditPanel
          {...props}
          isEmpty={isEmpty}
          personalGroups={personalGroups}
          projectGroups={projectGroups}
          projectId={projectId}
          hasManageAppAuth={hasManageAppAuth}
        />
      }
      getPopupContainer={() => itemRef.current!}
      autoDestroy
    >
      <div ref={itemRef}>
        <Con icon={<Icon className="operationIcon" icon={'addto-folder'} />}>
          {_l('设置分组%01010')}
          <Icon icon="arrow-right-tip" className="Right mTop11" />
        </Con>
      </div>
    </Trigger>
  );
}
