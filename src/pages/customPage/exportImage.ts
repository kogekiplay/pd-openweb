import { TinyColor } from '@ctrl/tinycolor';
import domtoimage from 'dom-to-image';
import _ from 'lodash';
import { reportTypes } from 'statistics/Charts/reportTypes';
import { isChartDarkMode, resolveChartThemeTokens } from 'src/common/theme/chartTheme';

const waitForLoad = (target: EventTarget, start: () => void, message: string) =>
  new Promise<void>((resolve, reject) => {
    const cleanup = () => {
      target.removeEventListener('load', loaded);
      target.removeEventListener('error', failed);
      target.removeEventListener('abort', failed);
    };
    const loaded = () => {
      cleanup();
      resolve();
    };
    const failed = () => {
      cleanup();
      reject(new Error(message));
    };
    target.addEventListener('load', loaded);
    target.addEventListener('error', failed);
    target.addEventListener('abort', failed);
    try {
      start();
    } catch (error) {
      cleanup();
      reject(error);
    }
  });

const blobToImg = async (blob: Blob) => {
  const reader = new FileReader();
  await waitForLoad(reader, () => reader.readAsDataURL(blob), 'Could not read the export image');
  const dataUrl = reader.result;
  if (typeof dataUrl !== 'string') throw new Error('Missing export image data');
  const img = new Image();
  await waitForLoad(
    img,
    () => {
      img.src = dataUrl;
    },
    'Could not decode the export image',
  );
  return img;
};

const imgToCanvas = img => {
  const canvas = document.createElement('canvas');
  canvas.width = img.width;
  canvas.height = img.height;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0);
  return canvas;
};

const addHintWatermark = (canvas: HTMLCanvasElement, layouts: { left: number; top: number }[]) => {
  return new Promise(resolve => {
    const text = _l('不支持打印');
    const ctx = canvas.getContext('2d');
    ctx.font = '40px';
    ctx.fillStyle = resolveChartThemeTokens({ isDark: isChartDarkMode() }).textSecondary;
    ctx.textAlign = 'center';
    layouts.forEach(({ left, top }) => {
      ctx.fillText(text, left, top);
    });
    resolve(canvas);
  });
};

const addUserWatermark = (canvas, currentProject) => {
  const getValue = key => {
    switch (key) {
      case 'mobilePhone':
        return (_.get(md, 'global.Account.mobilePhone') || '').substr(-4, 4);
      case 'email':
        return (_.get(md, 'global.Account.email') || '').replace(/@.*/g, '');
      case 'companyName':
        return currentProject.companyName || '';
      default:
        return _.get(md, `global.Account.${key}`) || '';
    }
  };

  const getContent = () => {
    if (currentProject.enabledWatermarkTxt) {
      return currentProject.enabledWatermarkTxt.replace(/\$(\w+)\$/g, (_, key) => getValue(key));
    }

    return md.global.Account.fullname + '/' + (getValue('mobilePhone') || getValue('email'));
  };

  const content = getContent();

  return new Promise(resolve => {
    const ctx = canvas.getContext('2d');

    ctx.font = '18px normal';
    ctx.fillStyle = new TinyColor(resolveChartThemeTokens({ isDark: isChartDarkMode() }).textPrimary)
      .setAlpha(0.06)
      .toRgbString();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const angle = (50 * Math.PI) / 180;
    const horizontalGap = 212;
    const verticalGap = 222;

    for (let y = 0; y < canvas.height; y += verticalGap) {
      for (let x = 0; x < canvas.width; x += horizontalGap) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle);
        ctx.fillText(content, 0, 0);
        ctx.restore();
      }
    }

    resolve(canvas);
  });
};

export const createFontLink = async () => {
  const link = document.createElement('link');
  link.className = 'fontlinksheet';
  link.rel = 'stylesheet';
  link.type = 'text/css';
  link.href = '/staticfiles/iconfont/iconfont.css';
  try {
    await waitForLoad(link, () => document.head.appendChild(link), 'Could not load export fonts');
    return link;
  } catch (error) {
    link.remove();
    throw error;
  }
};

export const exportImage = async ({ pageBgColor, isUserWatermark, currentProject }): Promise<Blob | undefined> => {
  const wrap =
    document.querySelector('.componentsWrap .react-grid-layout') || document.querySelector('.customPageContent');
  if (!(wrap instanceof HTMLElement)) return undefined;

  const { left: wrapLeft, top: wrapTop } = wrap.getBoundingClientRect();
  const embedUrls = wrap.querySelectorAll('.widgetContent.embedUrl');
  const countryLayers = [
    ...wrap.querySelectorAll(`.statisticsCard-${reportTypes.CountryLayer}`),
    ...wrap.querySelectorAll(`.statisticsCard-${reportTypes.WorldMap}`),
  ]
    .map(item => item.parentElement?.parentElement)
    .filter((item): item is HTMLElement => item instanceof HTMLElement);
  const { offsetWidth, offsetHeight } = wrap;
  const blob = await domtoimage.toBlob(wrap, {
    bgcolor: pageBgColor || resolveChartThemeTokens({ isDark: isChartDarkMode() }).surfaceColor,
    width: offsetWidth,
    height: offsetHeight,
    filter: (node: Node) => !(node instanceof Element && node.classList.contains('mapboxgl-ctrl')),
  });
  const canvas = imgToCanvas(await blobToImg(blob));
  const layouts = [...embedUrls, ...countryLayers].map(el => {
    const { left, width, top, height } = el.getBoundingClientRect();
    return { left: left - wrapLeft + width / 2, top: top - wrapTop + height / 2 };
  });
  await addHintWatermark(canvas, layouts);
  if (isUserWatermark) await addUserWatermark(canvas, currentProject);
  return new Promise(resolve => canvas.toBlob(result => resolve(result ?? undefined)));
};
