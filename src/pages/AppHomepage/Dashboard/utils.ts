import { generate } from '@ant-design/colors';
import _ from 'lodash';
import styled from 'styled-components';
import { isChartDarkMode } from 'src/common/theme/chartTheme';
import { PLATFORM_PRIMARY, primaryTextColor } from 'src/common/theme/palette';
import { getRgbaByColor } from 'src/utils/controlCommon';
import { APP_NAV_DARK, APP_NAV_GRAY, APP_NAV_WHITE } from 'src/utils/domain/app/color';

export const getGreetingText = () => {
  const hours = new Date().getHours();

  switch (true) {
    case hours < 6:
      return _l('凌晨好');
    case hours < 12:
      return _l('上午好');
    case hours < 18:
      return _l('下午好');
    default:
      return _l('晚上好');
  }
};

export const getAppOrItemColor = (
  appItem: { iconColor?: string | undefined; navColor?: string | undefined; lightColor?: string | undefined },
  isItem?: boolean,
) => {
  const iconColor = appItem.iconColor || PLATFORM_PRIMARY;
  const navColor = appItem.navColor || iconColor;
  const black = APP_NAV_DARK === navColor;
  const light = [appItem.lightColor, APP_NAV_WHITE, APP_NAV_GRAY].includes(navColor);

  const appBgColor = light ? appItem.lightColor : navColor || iconColor;
  const appIconColor = black || light ? iconColor : 'var(--color-white)';
  const itemIconColor = black || light ? iconColor : appBgColor;
  return {
    bg: isItem ? getRgbaByColor(itemIconColor!, '0.08') : appBgColor,
    iconColor: isItem ? itemIconColor : appIconColor,
  };
};

export const themeColors = [
  PLATFORM_PRIMARY,
  '#2F54EB',
  '#732ED1',
  '#1EBCD5',
  '#4CAF50',
  '#FF0000',
  '#EB2F96',
  '#FD982E',
  '#FADB14',
];

/**
 * 选中项**文字**用的深一档。
 *
 * 【为什么不能直接用 themeColor】它是组织自选的平台色，拿来当文字压在 10% 同色浅底上，
 * 实测粉色那档只有 3.40，12px 要 4.5。这里取 antd 色阶第 8 级 ——
 * 和主题引擎的 --color-primary-text 同一个算法（palette.ts 的 primaryTextColor），
 * 只是侧边栏这套颜色不走引擎、是自己算的，所以要在这里对齐一次。
 */
const textTone = (color: string) => primaryTextColor(color, isChartDarkMode() ? 'dark' : 'light');

/** 平台默认色，和 theme-default.less 的 --color-primary 一致 */
const DEFAULT_THEME = PLATFORM_PRIMARY;

export const getDashboardColor = (color: string | undefined) => {
  //默认主题
  if (!color || (!_.includes(themeColors, color) && !color.startsWith('#'))) {
    return {
      bgColor: 'var(--color-background-secondary)',
      themeColor: DEFAULT_THEME,
      textColor: textTone(DEFAULT_THEME),
      activeColor: getRgbaByColor(DEFAULT_THEME, '0.1'),
      hoverColor: getRgbaByColor(DEFAULT_THEME, '0.16'),
    };
  }

  return {
    bgColor:
      color !== DEFAULT_THEME
        ? color === '#d4b106'
          ? 'var(--color-yellow-black)'
          : generate(color)[0]
        : 'var(--color-background-secondary)',
    themeColor: color,
    textColor: textTone(color),
    activeColor: getRgbaByColor(color, '0.1'),
    hoverColor: getRgbaByColor(color, '0.16'),
  };
};

export const urlToBase64 = (url: string) => {
  return fetch(url)
    .then(response => response.blob())
    .then(blob => {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
    });
};

export const getUrlWithRandomQuery = (url = '', random = Math.random()) => {
  return `${url}?${random}`;
};

export const getImageBase64UploadData = (base64 = '', ext = 'jpg') => {
  const imageExt = String(ext).replace(/^\./, '').toLowerCase() === 'gif' ? 'gif' : 'jpeg';

  return String(base64).replace(`data:image/${imageExt};base64,`, '');
};

export const coverUrls = [
  'ProjectLogo/bulletin_1.jpg',
  'ProjectLogo/bulletin_2.jpg',
  'ProjectLogo/bulletin_3.jpg',
  'ProjectLogo/bulletin_4.jpg',
  'ProjectLogo/bulletin_5.jpg',
  'ProjectLogo/bulletin_6.jpg',
  'ProjectLogo/bulletin_7.jpg',
  'ProjectLogo/bulletin_8.jpg',
];

export const chartRefreshOptions = [
  { text: _l('关闭'), value: 0 },
  { text: _l('30秒'), value: 30 },
  { text: _l('1分钟'), value: 60 },
  { text: _l('2分钟'), value: 120 },
  { text: _l('3分钟'), value: 180 },
  { text: _l('4分钟'), value: 240 },
  { text: _l('5分钟'), value: 300 },
];

export const MODULE_TYPES = {
  APP_COLLECTION: 0,
  RECENT: 1,
  ROW_COLLECTION: 2,
  CHART_COLLECTION: 3,
};

export const CardItem = styled.div`
  display: flex;
  flex-direction: column;
  min-width: 0;
  background: var(--color-background-primary);
  padding-bottom: var(--space-3);
  box-shadow: var(--shadow-sm);
  border-radius: var(--radius-md);
  margin-bottom: var(--space-5);

  &.bulletinBoard {
    padding: 0;
  }
  &.appCollectCard {
    min-height: 118px;
    .autosize {
      height: auto !important;
    }
  }
  &.recentCard,
  &.rowCollectCard {
    max-height: 300px;
    &.halfWidth {
      height: 300px;
    }
  }
  &.recentCard {
    min-height: 118px;
  }
  &.rowCollectCard {
    min-height: 100px;
  }
  .cardTitle {
    height: 48px;
    display: flex;
    align-items: center;
    padding: 0 var(--space-2) 0px var(--space-5);
    position: relative;
    .titleText {
      display: flex;
      align-items: center;
      font-size: 17px;
      font-weight: bold;
      img {
        width: 24px;
        height: 24px;
        margin-right: var(--space-1);
      }
    }
    .viewAll {
      display: flex;
      align-items: center;
      padding: 6px var(--space-1) 6px 10px;
      margin-top: -4px;
      border-radius: var(--radius-sm);
      color: var(--color-text-tertiary);
      cursor: pointer;
      &:hover {
        background-color: var(--color-background-hover);
      }
    }
  }
  .emptyWrapper {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    color: var(--color-text-secondary);
    font-size: var(--font-md);
    margin-top: 36px;
    margin-bottom: 36px;
    img {
      width: 80px;
      height: 80px;
      margin-bottom: var(--space-2);
    }
    .boldText {
      font-weight: bold;
      margin-left: var(--space-1);
      margin-right: var(--space-1);
      color: var(--color-text-title);
    }
  }
`;
