import { hasPermission } from 'src/components/checkPermission';
import type { PermissionId } from 'src/components/checkPermission/types';
import { PERMISSION_ENUM } from 'src/pages/Admin/enum';

export const CREATE_TASK_PERMISSIONS = [PERMISSION_ENUM.CREATE_SYNC_TASK_FEATURE, PERMISSION_ENUM.CREATE_SYNC_TASK];
export const VIEW_TASK_PERMISSIONS = [...CREATE_TASK_PERMISSIONS, PERMISSION_ENUM.MANAGE_SYNC_TASKS];

export function getDataIntegrationPermissions(myPermissions: readonly PermissionId[]) {
  const canCreateTask = hasPermission(myPermissions, CREATE_TASK_PERMISSIONS);
  const canViewTasks = hasPermission(myPermissions, VIEW_TASK_PERMISSIONS);
  const canManageSources = canCreateTask || hasPermission(myPermissions, PERMISSION_ENUM.MANAGE_DATA_SOURCES);
  const canAccessMirror = hasPermission(myPermissions, PERMISSION_ENUM.MANAGE_DATA_MIRROR);
  return {
    hasAccess: canViewTasks || canManageSources || canAccessMirror,
    noCreateTaskMenu: !canCreateTask,
    noSyncTaskMenu: !canViewTasks,
    noSourceMenu: !canManageSources,
    noMirrorMenu: !canAccessMirror,
    noStatsMenu: !canCreateTask,
  };
}
