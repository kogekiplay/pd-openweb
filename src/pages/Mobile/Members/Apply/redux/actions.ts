import { Dialog } from 'antd-mobile';
import ajaxRequest from 'src/api/appManagement';
import type { AppDispatch } from 'src/redux/types';
import { getTranslateInfo } from 'src/utils/app';

export const getAppApplyInfo =
  ({ appId }: { appId?: string | undefined }) =>
  (dispath: AppDispatch) => {
    dispath({
      type: 'APPLY_LIST_START',
    });
    Promise.all([
      ajaxRequest
        .getAppApplyInfo({
          appId,
        })
        .then(),
      ajaxRequest
        .getRolesWithUsers({
          appId,
        })
        .then(),
    ]).then(res => {
      const [applyList, roleList] = res;
      const translatedRoleList = roleList.map((item: { roleId: string; name: string }) => ({
        ...item,
        name: getTranslateInfo(appId!, null, item.roleId).name || item.name,
      }));

      dispath({
        type: 'UPDATE_APPLY_LIST',
        data: {
          applyList,
          roleList: translatedRoleList,
        },
      });
      dispath({
        type: 'APPLY_LIST_OVER',
      });
    });
  };

export const editAppApplyStatus = (params: Parameters<typeof ajaxRequest.editAppApplyStatus>[0] & { appId?: string }) => (dispath: AppDispatch) => {
  ajaxRequest.editAppApplyStatus(params).then(res => {
    if (res) {
      alert(_l('操作成功'));
      dispath(
        getAppApplyInfo({
          appId: params.appId,
        }),
      );
    } else {
      Dialog.alert({
        content: _l('失败'),
      });
    }
  });
};
