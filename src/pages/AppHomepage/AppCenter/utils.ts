import _ from 'lodash';
import { getEmbedValue } from 'src/components/Form/core/formUtils/helper';
import { transferValue } from 'src/utils/controlCommon';

export const DASHBOARD_THEME_ASSET_URL_PREFIX = 'https://fp1.mingdaoyun.cn/dashboard/assets';

interface DashboardTheme {
  themeKey: string;
  bannerExt?: string | undefined;
}

interface DashboardThemeConfig<T extends DashboardTheme> {
  channels?: Record<string, string | string[]> | undefined;
  themes?: T[] | undefined;
}

interface CachedWorksheet {
  groupId?: string | undefined;
  worksheetId?: string | undefined;
  viewId?: string | undefined;
}

const getThemeAssetBaseUrl = (themeKey: string, assetUrlPrefix = DASHBOARD_THEME_ASSET_URL_PREFIX) =>
  `${String(assetUrlPrefix).replace(/\/$/, '')}/${themeKey}`;

export const getAdvancedThemeChannel = (host: string) =>
  String(host || '').includes('www.mingdao.com') ? 'prod' : 'test';

export const getAdvancedThemeBulletinPicExt = (theme: unknown) => {
  const ext = String(_.get(theme, 'bannerExt') || '')
    .replace(/^\./, '')
    .toLowerCase();

  return ext === 'gif' ? 'gif' : 'jpg';
};

export const getAdvancedThemeAssetUrls = (themeKey: string, assetUrlPrefix = DASHBOARD_THEME_ASSET_URL_PREFIX) => {
  const assetBaseUrl = getThemeAssetBaseUrl(themeKey, assetUrlPrefix);

  return {
    appIcon: `${assetBaseUrl}/app.png`,
    appCollectIcon: `${assetBaseUrl}/app_collect.png`,
    chartCollectIcon: `${assetBaseUrl}/chart.png`,
    recordFavIcon: `${assetBaseUrl}/record.png`,
    processIcon: `${assetBaseUrl}/process.png`,
    recentIcon: `${assetBaseUrl}/recent.png`,
    bgImg: `${assetBaseUrl}/background.png`,
  };
};

const getChannelThemeKeys = (themeConfig: DashboardThemeConfig<DashboardTheme>, themeChannel: string, themes: DashboardTheme[]) => {
  const channelThemeKeys = (themeConfig.channels || {})[themeChannel];

  if (_.isArray(channelThemeKeys)) {
    return channelThemeKeys;
  }

  if (_.isString(channelThemeKeys)) {
    return [channelThemeKeys];
  }

  return themes.map(item => item.themeKey);
};

export const formatAdvancedThemes = <T extends DashboardTheme>(
  themeConfig: DashboardThemeConfig<T> | T[] | null | undefined,
  { channel: themeChannel = 'test', assetUrlPrefix = DASHBOARD_THEME_ASSET_URL_PREFIX } = {},
) => {
  const config = themeConfig || {};
  const configThemes = _.get(config, 'themes') as T[] | undefined;
  const themes = _.isArray(config) ? config : _.isArray(configThemes) ? configThemes : [];
  const themeMap = _.keyBy(themes, 'themeKey');
  const themeKeys = _.isArray(themeConfig)
    ? themes.map(item => item.themeKey)
    : getChannelThemeKeys(config as DashboardThemeConfig<T>, themeChannel, themes);

  return themeKeys
    .map(themeKey => themeMap[themeKey])
    .filter(_.identity)
    .map(item => {
      const assetBaseUrl = getThemeAssetBaseUrl(item!.themeKey, assetUrlPrefix);

      return {
        ...item!,
        assetBaseUrl,
        themeIcon: `${assetBaseUrl}/main.png`,
        bulletinPic: `${assetBaseUrl}/banner.${getAdvancedThemeBulletinPicExt(item)}`,
      };
    });
};

export function getAppNavigateUrl(appId: string, pcNaviStyle: unknown, selectAppItmeType = 2) {
  const storage = safeParse(localStorage.getItem(`mdAppCache_${md.global.Account.accountId}_${appId}`) || '{}');

  if (storage && selectAppItmeType === 2) {
    const { lastGroupId, lastWorksheetId, lastViewId } = storage;

    if (pcNaviStyle === 2) {
      return lastGroupId ? `/app/${appId}/${lastGroupId}?from=insite` : `/app/${appId}`;
    }

    if (lastGroupId && lastWorksheetId && lastViewId) {
      return `/app/${appId}/${[lastGroupId, lastWorksheetId, lastViewId].join('/')}?from=insite`;
    } else if (lastGroupId && lastWorksheetId) {
      return `/app/${appId}/${[lastGroupId, lastWorksheetId].join('/')}?from=insite`;
    } else if (lastGroupId) {
      return `/app/${appId}/${lastGroupId}?from=insite`;
    } else {
      return `/app/${appId}`;
    }
  } else {
    return `/app/${appId}`;
  }
}

export const getAppItemUrl = (appId: string, appSectionId: string, worksheetId: string) => {
  const storage: { worksheets?: CachedWorksheet[] } = safeParse(localStorage.getItem(`mdAppCache_${md.global.Account.accountId}_${appId}`) || '{}');
  const cacheViewId = (
    (storage.worksheets || []).filter(w => w.groupId === appSectionId && w.worksheetId === worksheetId)[0] || {}
  ).viewId;

  return cacheViewId
    ? `/app/${appId}/${appSectionId}/${worksheetId}/${cacheViewId}`
    : `/app/${appId}/${appSectionId}/${worksheetId}`;
};

export const transferExternalLinkUrl = (urlTemplate: string | undefined, projectId: string, appId: string) => {
  let transferUrl = '';
  const urlValue = transferValue(urlTemplate);
  urlValue.forEach(item => {
    const { cid, staticValue } = item;

    if (cid) {
      transferUrl += getEmbedValue({ projectId, appId }, cid);
    } else {
      transferUrl += staticValue;
    }
  });
  return transferUrl;
};

export const getFilterApps = <T extends { enName?: string | undefined; name?: string | undefined }>(apps: T[], keywords: string) => {
  if (!keywords.trim()) {
    return apps;
  }

  return apps.filter(
    app => [app.enName, app.name].filter(_.identity).join('').toLowerCase().indexOf(keywords.trim().toLowerCase()) > -1,
  );
};
