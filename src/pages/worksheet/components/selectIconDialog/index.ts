import { dialogSelectIcon } from 'ming-ui/functions';
import appManagementApi from 'src/api/appManagement';
import homeAppApi from 'src/api/homeApp';
import { updateAppItemInfo, updateSheetListAppItem } from 'worksheet/redux/actions/sheetList';
import { getAppSectionRef } from 'src/pages/PageHeader/AppPkgHeader/LeftAppGroup';
import store from 'src/redux/configureStore';
import { isLeftAppNavigation } from 'src/utils/appNavigation';

interface SelectIconDialogProps {
  name: string;
  icon?: string | undefined;
  appId?: string | undefined;
  workSheetId: string;
  groupId?: string | undefined;
  isActive?: boolean | undefined;
  appItem: { type?: number | undefined; parentGroupId?: string | undefined };
  updateSheetListAppItem: (id: string, change: { workSheetName?: string; icon?: string | undefined; iconUrl?: string | undefined }) => void;
  [option: string]: unknown;
}

export default (props: SelectIconDialogProps) => {
  const { iconColor } = store.getState().appPkg;
  const originalName = props.name;
  const originalIcon = props.icon;

  const onChange = (newName: string, newIcon: string | undefined) => {
    const { appItem, workSheetId, appId, groupId, icon } = props;

    if (appItem.type === 2) {
      homeAppApi
        .updateAppSection({
          appId,
          appSectionId: workSheetId,
          appSectionName: newName,
          icon: newIcon || icon,
        })
        .then(() => {
          updateName(newName);
          updateIcon({ icon: newIcon || icon });
        })
        .catch(() => {
          alert(_l('修改分组名称失败'), 2);
        });
    } else {
      appManagementApi
        .editWorkSheetInfoForApp({
          appId,
          appSectionId: appItem.parentGroupId || groupId,
          workSheetId,
          workSheetName: newName,
          icon: newIcon || icon,
        })
        .then(() => {
          updateName(newName);
          updateIcon({ icon: newIcon || icon });
        })
        .catch(() => {
          alert(_l('修改工作表名称失败'), 2);
        });
    }
  };

  const updateName = (newName: string) => {
    const { workSheetId, isActive, appItem, groupId } = props;
    const name = (newName || originalName).slice(0, 100);
    const { currentPcNaviStyle } = store.getState().appPkg;
    isActive && store.dispatch(updateAppItemInfo(workSheetId, appItem.type!, name));

    if (isLeftAppNavigation(currentPcNaviStyle)) {
      const singleRef = getAppSectionRef(groupId!);
      singleRef!.dispatch(updateSheetListAppItem(workSheetId, { workSheetName: newName }));
    } else {
      props.updateSheetListAppItem(workSheetId, { workSheetName: newName });
    }
  };

  const updateIcon = (args: { icon: string | undefined; iconUrl?: string | undefined }) => {
    const { workSheetId, groupId } = props;
    const { currentPcNaviStyle } = store.getState().appPkg;

    if (isLeftAppNavigation(currentPcNaviStyle)) {
      const singleRef = getAppSectionRef(groupId!);
      singleRef!.dispatch(updateSheetListAppItem(workSheetId, args));
    } else {
      props.updateSheetListAppItem(workSheetId, args);
    }
  };

  dialogSelectIcon({
    ...props,
    hideColor: true,
    name: originalName,
    iconColor,
    onChange: ({ name, icon: newIcon }: { name?: string | undefined; icon?: string | undefined }) => {
      const newName = name!.slice(0, 100);

      if ((newName && newName !== originalName) || originalIcon !== newIcon) {
        onChange(newName, newIcon);
      }
    },
    onModify: ({ name, icon, iconUrl }: { name?: string; icon?: string; [key: string]: any }) => {
      name && updateName(name);
      icon && iconUrl && updateIcon({ icon, iconUrl });
    },
  });
};
