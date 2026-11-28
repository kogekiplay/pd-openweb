import { useContext, useEffect, useState } from 'react';
import { ConfigProvider } from 'antd';
import classNames from 'classnames';
import _ from 'lodash';
import { emitter } from 'src/utils/common';
import { getCurrentProject } from 'src/utils/project';
import { computeWatermarkLayout } from './waterMarkLayout';

/**
 * 返回当前显示设备的物理像素分辨率与CSS像素分辨率之比
 *
 * @param context
 * @see api 有些废弃了，其实类型 CanvasRenderingContext2D
 */
const getPixelRatio = context => {
  if (!context) {
    return 1;
  }

  const backingStore =
    context.backingStorePixelRatio ||
    context.webkitBackingStorePixelRatio ||
    context.mozBackingStorePixelRatio ||
    context.msBackingStorePixelRatio ||
    context.oBackingStorePixelRatio ||
    context.backingStorePixelRatio ||
    1;
  return (window.devicePixelRatio || 1) / backingStore;
};

const WaterMark = props => {
  const {
    children,
    style,
    className,
    markStyle,
    markClassName,
    zIndex = 9,
    gapX = 212,
    gapY = 222,
    width = 120,
    height = 64,
    rotate = -22, // 默认旋转 -22 度
    image,
    content,
    offsetLeft,
    offsetTop,
    fontStyle = 'normal',
    fontWeight = 'normal',
    fontColor = 'rgba(0,0,0,.15)',
    fontSize = 16,
    fontFamily = 'sans-serif',
    prefixCls: customizePrefixCls,
  } = props;

  const { getPrefixCls } = useContext(ConfigProvider.ConfigContext);
  const prefixCls = getPrefixCls('pro-layout-watermark', customizePrefixCls);
  const wrapperCls = classNames(`${prefixCls}-wrapper`, className);
  const waterMakrCls = classNames(prefixCls, markClassName);
  const initialLayout = computeWatermarkLayout({
    gapX,
    gapY,
    width,
    height,
    offsetLeft,
    offsetTop,
    fontSize,
    image,
    content,
  });
  const [base64Url, setBase64Url] = useState('');
  const [tileWidth, setTileWidth] = useState(() => initialLayout.width + initialLayout.gap[0]);

  useEffect(() => {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const ratio = getPixelRatio(ctx);
    const layout = computeWatermarkLayout({
      gapX,
      gapY,
      width,
      height,
      offsetLeft,
      offsetTop,
      fontSize,
      image,
      content,
    });
    const angleRad = (Math.PI / 180) * Number(rotate);

    if (ctx) {
      if (image) {
        const cssWidth = gapX + width;
        const cssHeight = gapY + height;
        const canvasOffsetLeft = offsetLeft || gapX / 2;
        const canvasOffsetTop = offsetTop || gapY / 2;

        canvas.setAttribute('width', `${cssWidth * ratio}px`);
        canvas.setAttribute('height', `${cssHeight * ratio}px`);
        ctx.translate(canvasOffsetLeft * ratio, canvasOffsetTop * ratio);
        ctx.rotate(angleRad);

        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.referrerPolicy = 'no-referrer';
        img.src = image;
        img.onload = () => {
          ctx.drawImage(img, 0, 0, width * ratio, height * ratio);
          setTileWidth(cssWidth);
          setBase64Url(canvas.toDataURL());
        };
      } else if (content) {
        const lines = (Array.isArray(content) ? content : [content]).map(item => String(item ?? ''));
        const markSize = layout.fontSize * ratio;
        const lineHeight = Math.ceil(layout.fontSize * 1.4);
        const fontDeclaration = `${fontStyle} normal ${fontWeight} ${markSize}px ${fontFamily}`;

        ctx.font = fontDeclaration;
        const measuredLineWidth = lines.reduce((maxWidth, line) => {
          const measured = typeof ctx.measureText === 'function' ? ctx.measureText(line).width / ratio : 0;
          return Math.max(maxWidth, Number.isFinite(measured) ? measured : 0);
        }, 0);

        const contentWidthCss = Math.max(layout.width, Math.ceil(measuredLineWidth));
        const contentHeightCss = Math.max(height, lines.length * lineHeight);
        const rotatedWidth = Math.ceil(
          Math.abs(contentWidthCss * Math.cos(angleRad)) + Math.abs(contentHeightCss * Math.sin(angleRad)),
        );
        const rotatedHeight = Math.ceil(
          Math.abs(contentWidthCss * Math.sin(angleRad)) + Math.abs(contentHeightCss * Math.cos(angleRad)),
        );
        const cssWidth = Math.max(gapX + width, rotatedWidth + Math.round(gapX * 0.6));
        const cssHeight = Math.max(gapY + height, rotatedHeight + Math.round(gapY * 0.6));

        canvas.setAttribute('width', `${cssWidth * ratio}px`);
        canvas.setAttribute('height', `${cssHeight * ratio}px`);

        // 更改 canvas 宽高会重置上下文状态，需在重设尺寸后重新设置字体和居中旋转绘制。
        ctx.font = fontDeclaration;
        ctx.fillStyle = fontColor;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.translate((cssWidth * ratio) / 2, (cssHeight * ratio) / 2);
        ctx.rotate(angleRad);

        const startY = -((lines.length - 1) * lineHeight * ratio) / 2;
        lines.forEach((line, index) => {
          ctx.fillText(line, 0, startY + index * lineHeight * ratio);
        });

        setTileWidth(cssWidth);
        setBase64Url(canvas.toDataURL());
      }
    } else {
      console.error('当前环境不支持Canvas');
    }
  }, [
    gapX,
    gapY,
    offsetLeft,
    offsetTop,
    rotate,
    fontStyle,
    fontWeight,
    width,
    height,
    fontFamily,
    fontColor,
    image,
    content,
    fontSize,
  ]);

  return (
    <div
      style={{
        position: 'relative',
        ...style,
      }}
      className={wrapperCls}
    >
      {children}
      <div
        className={waterMakrCls}
        style={{
          zIndex,
          position: 'absolute',
          left: 0,
          top: 0,
          width: '100%',
          height: '100%',
          backgroundSize: `${tileWidth}px`,
          pointerEvents: 'none',
          backgroundRepeat: 'repeat',
          backgroundImage: `url('${base64Url}')`,
          ...markStyle,
        }}
      />
    </div>
  );
};

export default props => {
  const currentProject =
    md.global.Account.accountId && props.projectId !== 'external' ? getCurrentProject(props.projectId, true) : {};

  useEffect(() => {
    window.hadWaterMark = true;
    return () => {
      window.hadWaterMark = false;
    };
  }, []);

  const [themeMode, setThemeMode] = useState(() => window.themeMode || 'light');
  useEffect(() => {
    const onThemeChange = mode => setThemeMode(mode || window.themeMode || 'light');
    emitter.on('CHANGE_THEME_MODE', onThemeChange);
    return () => emitter.off('CHANGE_THEME_MODE', onThemeChange);
  }, []);
  const fontColor = themeMode === 'dark' ? 'rgba(255, 255, 255, 0.18)' : 'rgba(0, 0, 0, .06)';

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
    if (md.global.Account.watermark == 1 && md.global.Account.isPortal && md.global.Account.watermarkTxt) {
      return md.global.Account.watermarkTxt.replace(/\$(\w+)\$/g, (_, key) => getValue(key));
    }

    if (currentProject.enabledWatermarkTxt) {
      return currentProject.enabledWatermarkTxt.replace(/\$(\w+)\$/g, (_, key) => getValue(key));
    }

    return md.global.Account.fullname + '/' + (getValue('mobilePhone') || getValue('email'));
  };

  if (
    (md.global.Account.accountId &&
      props.projectId !== 'external' &&
      (currentProject.enabledWatermark || (md.global.Account.watermark == 1 && md.global.Account.isPortal))) ||
    props.showWaterMark
  ) {
    return (
      <WaterMark
        content={getContent()}
        className="w100 h100"
        rotate={-45}
        fontSize={18}
        gapX={200}
        gapY={200}
        fontColor={fontColor}
        markStyle={{ zIndex: props.zIndex || 100000000 }}
        {...props}
      >
        {props.children}
      </WaterMark>
    );
  }

  return props.children;
};
