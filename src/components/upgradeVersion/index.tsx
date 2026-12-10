import _ from 'lodash';
import 'src/pages/PageHeader/components/NetState/index.less';
import { getCurrentProject, getSyncLicenseInfo } from 'src/utils/project';

/**
 * 升级版本dialog
 */
export const upgradeVersionDialog = options => {
  const hint = options.hint || _l('当前版本无法使用此功能');
  const explainText = options.explainText || _l('请升级至专业版或旗舰版解锁开启');
  const isExternal = _.isEmpty(getCurrentProject(options.projectId)); // 是否为外协人员

  const descFunc = () => {
    return (
      <div className="netStateWrap">
        <div className="imgWrap" />
        <div className="hint">{hint}</div>
        {!window.platformENV.isOverseas &&
          !window.platformENV.isLocal &&
          !md.global.Account.isPortal &&
          !isExternal &&
          options.explainText && <div className="explain">{explainText}</div>}
      </div>
    );
  };

  if (options.dialogType === 'content') {
    return <div className="upgradeWrap">{descFunc()}</div>;
  }

  const dialog = {
    className: options.className || 'upgradeVersionDialogBtn',
    title: '',
    description: descFunc(),
    noFooter: true,
  };
  void import(/* webpackChunkName: "conditional-dialog" */ 'ming-ui/components/Dialog')
    .then(({ default: Dialog }) => Dialog.confirm(dialog))
    .catch(() => {
      if (typeof alert === 'function') alert(_l('加载失败，请重试'), 2);
    });
  return undefined;
};

/**
 * 功能埋点授权显示升级版本内容dialogType： dialog弹层（默认） content 页面
 */
// extra / onOk 绝大多数调用点不传，标成可选；不标的话它们算必填参数，一律报 TS2554
export function buriedUpgradeVersionDialog(
  projectId?: string,
  featureId?: number | string,
  extra?: { explainText?: string; dialogType?: string },
  onOk?: () => void,
) {
  const { Versions = [] } = md.global || {};
  const { licenseType, version = {} } = getSyncLicenseInfo(projectId);
  const { explainText = '', dialogType } = extra || {};
  let upgradeName, versionType;

  if (!window.platformENV.isOverseas && !window.platformENV.isLocal) {
    const TYPE_NAME = { 1: _l('标准版'), 2: _l('专业版'), 3: _l('旗舰版') };

    const getFeatureType = versionIdV2 => {
      const versionInfo = _.find(Versions || [], item => item.VersionIdV2 === versionIdV2) || {};
      return {
        versionName: TYPE_NAME[versionIdV2],
        versionType: versionIdV2,
        type: (_.find(versionInfo.Products || [], item => item.ProductType === featureId) || {}).Type,
      };
    };

    let usableVersion = [getFeatureType('1'), getFeatureType('2'), getFeatureType('3')].filter(
      item => item.type === '1',
    )[0];

    if (featureId === 38) {
      const nextVersionType = parseInt(version.versionIdV2 || '0') + 1;

      usableVersion = {
        versionName: TYPE_NAME[nextVersionType],
        versionType: TYPE_NAME[nextVersionType] ? nextVersionType : undefined,
      };
    }

    upgradeName = (usableVersion || {}).versionName;
    versionType = (usableVersion || {}).versionType;
  }

  return upgradeVersionDialog({
    projectId,
    featureId,
    isFree: licenseType === 0 || licenseType === 2,
    explainText:
      window.platformENV.isOverseas || window.platformENV.isLocal || md.global.Account.isPortal
        ? _l('请升级版本')
        : explainText || (upgradeName ? _l('请升级至%0解锁开启', upgradeName) : _l('请升级版本')),
    versionType,
    dialogType,
    onOk,
  });
}

// 验证网络是否到期异步
export const expireDialogAsync = function (projectId: string | undefined) {
  return new Promise<void>((resolve, reject) => {
    // 个人
    if (!projectId) {
      resolve();
    } else {
      if (getCurrentProject(projectId, true).licenseType === 0) {
        upgradeVersionDialog({
          projectId,
          explainText: _l('请升级至付费版解锁开启'),
          isFree: true,
        });
        reject();
      } else {
        resolve();
      }
    }
  });
};
