import quickSelectUser from 'ming-ui/functions/quickSelectUser';
import type { SelectedQuickUser } from 'ming-ui/functions/quickSelectUser/types';

interface ChangeOwnerOptions {
  recordId?: string;
  ownerAccountId?: string;
  appId?: string;
  projectId?: string;
  /** 选人浮层的锚点元素 */
  target?: HTMLElement | null;
  changeOwner: (users: SelectedQuickUser[], accountId: string) => void;
}

export function handleChangeOwner({
  recordId,
  ownerAccountId,
  appId,
  projectId,
  target,
  changeOwner,
}: ChangeOwnerOptions) {
  function selectOwner(users: SelectedQuickUser[]) {
    const selectedUser = users[0];
    if (!selectedUser) return;

    if (selectedUser.accountId === md.global.Account.accountId) {
      selectedUser.fullname = md.global.Account.fullname;
    }
    changeOwner(users, selectedUser.accountId);
  }

  quickSelectUser(target, {
    sourceId: recordId,
    projectId: projectId,

    showMoreInvite: false,
    isTask: false,
    tabType: 3,
    appId,
    includeUndefinedAndMySelf: true,
    selectedAccountIds: [ownerAccountId],
    offset: {
      top: 16,
      left: 0,
    },
    zIndex: 10001,
    SelectUserSettings: {
      unique: true,
      projectId: projectId,
      selectedAccountIds: [ownerAccountId],
      callback: selectOwner,
    },
    selectCb: selectOwner,
  });
}
