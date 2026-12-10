import type { jsPDF as JsPdf } from 'jspdf';
import _ from 'lodash';
import PDFObject from 'pdfobject';
import {
  BAR_LABEL_SIZE,
  BAR_LABEL_SIZES,
  BAR_LAYOUT,
  PRINT_TYPE,
  QR_LABEL_SIZE,
  QR_LABEL_SIZES,
  QR_LAYOUT,
} from './enum';
import genQrDataurl, { QRErrorCorrectLevel } from './genQrDataurl';
import { A4_OPTS, A4_SIZE } from './printConfig';
import type { LabelRecord, PrintLabelConfig, QrPdfOptions } from './types';
import { createBarLabeObjectFromConfig, createQrLabeObjectFromConfig } from './util';

const QR_TEXT_INK = '#151515';

function getCanvasContext(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas 2D context is unavailable');
  return context;
}

function cutString(text: string, maxWidth: number, fontSize: number, maxLine = 3): string[] {
  text = text.slice(0, 300);
  let result;
  let width = 0;
  const lines = [];
  let i, j;
  const canvas = document.createElement('canvas');
  const ctx = getCanvasContext(canvas);
  ctx.textBaseline = 'hanging';
  ctx.font = fontSize + 'px PingFang SC';

  while (text.length) {
    for (i = text.length; ctx.measureText(text.substr(0, i)).width > maxWidth; i--);

    result = text.substr(0, i);

    if (i !== text.length) {
      for (j = 0; result.indexOf(' ', j) !== -1; j = result.indexOf(' ', j) + 1);
    }

    const line = result.substr(0, j || result.length);
    lines.push(line);
    width = Math.max(width, ctx.measureText(line).width);
    text = text.substr(line.length, text.length);
    if (text.length && lines.length + 1 > maxLine) {
      lines[lines.length - 1] = line.slice(0, -1) + '...';
      break;
    }
  }

  return lines;
}

function genTextCanvas({
  text,
  fontSize = 12,
  color = QR_TEXT_INK,
  width = 100,
  isCenter = false,
  lineHeight = 1.2,
  pixelScale = 1,
  firstIsBigger = false,
  bolder = false,
  lineOverEllipsis = false,
}: {
  text: string | string[];
  fontSize?: number | undefined;
  color?: string | undefined;
  width?: number | undefined;
  isCenter?: boolean | undefined;
  lineHeight?: number | undefined;
  pixelScale?: number | undefined;
  firstIsBigger?: boolean | undefined;
  bolder?: boolean | undefined;
  lineOverEllipsis?: boolean | undefined;
}): HTMLCanvasElement {
  let texts;

  if (!_.isArray(text)) {
    texts = [text];
  } else {
    texts = text;
  }

  if (!texts[0]) {
    firstIsBigger = false;
  }

  if (pixelScale && pixelScale > 1) {
    width = width * pixelScale;
    fontSize = fontSize * pixelScale;
  }

  texts = texts.filter((t): t is string => Boolean(t));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = fontSize * lineHeight * texts.length;
  const ctx = getCanvasContext(canvas);
  ctx.textBaseline = 'hanging';
  if (isCenter) {
    ctx.textAlign = 'center';
  }

  ctx.fillStyle = color;
  ctx.font = `${bolder ? 'bold ' : ''}${fontSize}px PingFang SC`;
  texts.forEach((t, i) => {
    if (lineOverEllipsis && ctx.measureText(t).width > width) {
      t = cutString(t, width, fontSize, 1)[0]!;
    }

    if (firstIsBigger && i === 0) {
      ctx.fillStyle = QR_TEXT_INK;
      ctx.font = `bold ${fontSize + 1}px PingFang SC`;
      ctx.fillText(t, isCenter ? width / 2 : 0, fontSize * lineHeight * i + 2);
      ctx.fillStyle = color;
      ctx.font = fontSize + 'px PingFang SC';
    } else {
      ctx.fillText(t, isCenter ? width / 2 : 0, fontSize * lineHeight * i + 2);
    }
  });
  if (_.isEmpty(texts)) {
    // canvas 为空时 添加到 pdf 会报错
    canvas.height = 1;
  }

  return canvas;
}

function getQrDataurl(
  url: string,
  options = {
    correctLevel: QRErrorCorrectLevel.H,
  },
) {
  return genQrDataurl({
    width: 100,
    height: 100,
    value: url,
    ...options,
  });
}

export class QrPdf {
  // 字段只在构造函数/各 renderXxx 里用 this.x = ... 赋值，TS 不当作字段声明，
  // 不写这几行每次读取都报 TS2339。declare 是纯类型声明，babel 整行擦除，运行时无影响。
  declare worksheetName: string;
  declare printType: number;
  declare layout: number;
  declare printData: LabelRecord[];
  declare correctLevel: number;
  declare config: PrintLabelConfig;
  /** jspdf 是动态 import 进来的，这里存的是【构造器】本身 */
  declare jsPDF: typeof JsPdf;
  declare doc: JsPdf;
  /** A4 版面的像素/毫米尺寸表，来自 ./printConfig */
  declare size: typeof A4_SIZE;
  /** 当前 A4 排版（几行几列），A4_OPTS 按 layout 取 */
  // A4_OPTS 是【数组】，索引类型要用 [number]；写成 keyof 会把 length/flat 这些
  // 数组自带成员也并进联合类型，后面解构 { col, row } 就全报 TS2339。
  declare option: (typeof A4_OPTS)[number];
  /** 打印预览用的临时容器 */
  declare $dialog: HTMLElement;

  constructor({ worksheetName, printType, layout, printData, correctLevel, config }: QrPdfOptions = {}) {
    this.worksheetName = worksheetName || '';
    this.correctLevel = correctLevel ?? QRErrorCorrectLevel.H;
    this.printType = printType ?? PRINT_TYPE.QR;
    this.printData = printData || [];
    this.layout = layout ?? QR_LAYOUT.PORTRAIT;
    this.config = config || {};
  }
  async render() {
    const jsPDF = await import('jspdf');
    this.jsPDF = jsPDF.jsPDF || jsPDF.default;

    switch (this.printType) {
      case PRINT_TYPE.A4:
        return this.renderA4();
      case PRINT_TYPE.QR:
        return this.renderQr();
      case PRINT_TYPE.BAR:
        return this.renderBar();
      default:
        throw new Error(`Unknown print type: ${this.printType}`);
    }
  }
  async renderQr() {
    const config = this.config;
    let width, height;

    if (config.labelSize === QR_LABEL_SIZE.CUSTOM) {
      width = config.labelCustomWidth;
      height = config.labelCustomHeight;
    } else {
      width = QR_LABEL_SIZES[config.labelSize!]!.width;
      height = QR_LABEL_SIZES[config.labelSize!]!.height;
    }

    this.doc = new this.jsPDF(this.config.layout === QR_LAYOUT.PORTRAIT ? 'p' : 'l', 'mm', [width!, height!], true);
    this.doc.setProperties({
      title: _l('打印二维码'),
    });
    let isFirst = true;

    while (this.printData.length) {
      const qrData = this.printData.shift()!;

      if (!isFirst) {
        this.doc.addPage();
      }

      const labelObject = createQrLabeObjectFromConfig(this.config, qrData.value, qrData.texts, { pixelRadio: 1.5 });
      await labelObject.render();
      this.doc.addImage(
        labelObject.canvas.toDataURL(),
        'PNG',
        0,
        0,
        this.doc.internal.pageSize.getWidth(),
        this.doc.internal.pageSize.getHeight(),
        '',
        'FAST',
      );
      isFirst = false;
    }
  }
  async renderBar() {
    const config = this.config;
    let width, height;

    if (config.labelSize === BAR_LABEL_SIZE.CUSTOM) {
      width = config.labelCustomWidth;
      height = config.labelCustomHeight;
    } else {
      width = BAR_LABEL_SIZES[config.labelSize!]!.width;
      height = BAR_LABEL_SIZES[config.labelSize!]!.height;
    }

    this.doc = new this.jsPDF(this.config.layout === BAR_LAYOUT.PORTRAIT ? 'p' : 'l', 'mm', [width!, height!], true);
    this.doc.setProperties({
      title: _l('打印条形码'),
    });
    let isFirst = true;

    while (this.printData.length) {
      const barData = this.printData.shift()!;

      if (!isFirst) {
        this.doc.addPage();
      }

      const labelObject = createBarLabeObjectFromConfig(this.config, barData.value, barData.texts, { pixelRadio: 1.5 });
      await labelObject.render();
      this.doc.addImage(
        labelObject.canvas.toDataURL(),
        'PNG',
        0,
        0,
        this.doc.internal.pageSize.getWidth(),
        this.doc.internal.pageSize.getHeight(),
        '',
        'FAST',
      );
      isFirst = false;
    }
  }
  async renderA4() {
    const options = A4_OPTS;
    this.size = A4_SIZE;
    this.option = options[this.layout]!;
    if (!this.option) return;
    this.doc = new this.jsPDF('p', 'mm', 'a4', true);
    this.doc.setProperties({
      title: _l('打印二维码'),
    });
    const { col, row } = this.option;
    const qrPages = _.chunk(this.printData, col && row ? col * row : 1);

    for (let pageIndex = 0; pageIndex < qrPages.length; pageIndex++) {
      if (pageIndex) {
        this.doc.addPage();
      }

      if (this.layout === 1) {
        this.render1x1(qrPages[pageIndex]!);
      } else {
        this.renderPage(qrPages[pageIndex]!);
      }
    }
  }
  renderPage(printData: LabelRecord[]) {
    let textCanvas;
    const { col = 1, row = 1, secFontSize = 12, textLeft = 0, width = 100, topLines = 3 } = this.option;
    let { textWidth = width } = this.option;
    const pixelScale = 2;
    const is2x2 = this.layout === 3;
    textWidth = textWidth || width;
    for (let rowIndex = 0; rowIndex < row; rowIndex++) {
      for (let colIndex = 0; colIndex < col; colIndex++) {
        const qrindex = rowIndex * col + colIndex;

        if (!printData[qrindex]) {
          return;
        }

        const texts = printData[qrindex].texts.map(t => t.text).filter((text): text is string => typeof text === 'string');
        const qrdataurl = getQrDataurl(printData[qrindex].value, {
          correctLevel: this.correctLevel || QRErrorCorrectLevel.H,
        });
        const titleTextCanvas = genTextCanvas({
          text: texts[0] ? cutString(texts[0], (textWidth || width) - 5, secFontSize, topLines) : _l('未命名'),
          fontSize: secFontSize,
          color: QR_TEXT_INK,
          width: textWidth,
          lineHeight: 1.5,
          pixelScale,
          bolder: true,
        });

        if (texts.length > 1) {
          textCanvas = genTextCanvas({
            text: texts.slice(1),
            fontSize: secFontSize,
            color: QR_TEXT_INK,
            width: textWidth,
            lineHeight: 1.5,
            pixelScale,
            lineOverEllipsis: true,
          });
        }

        const colgap = is2x2
          ? (A4_SIZE.px.width - col * width) / (col + 1)
          : (A4_SIZE.px.width - col * (width + textLeft + textWidth)) / (col + 1);
        const rowgap = is2x2
          ? (A4_SIZE.px.height - row * (width + textLeft + textWidth)) / (row + 1)
          : (A4_SIZE.px.height - row * width) / (row + 1);
        const qrLeft = is2x2
          ? colgap + (colgap + width) * colIndex
          : colgap + (colgap + width + textLeft + textWidth) * colIndex;
        const qrTop = is2x2
          ? rowgap + (rowgap + width + textLeft + textWidth) * rowIndex
          : rowgap + (rowgap + width) * rowIndex;
        this.doc.addImage(
          qrdataurl,
          'JPEG',
          (qrLeft / A4_SIZE.px.width) * A4_SIZE.mm.width,
          (qrTop / A4_SIZE.px.width) * A4_SIZE.mm.width,
          (width / A4_SIZE.px.width) * A4_SIZE.mm.width,
          (width / A4_SIZE.px.width) * A4_SIZE.mm.width,
          '',
          'FAST',
        );
        this.doc.addImage(
          titleTextCanvas.toDataURL(),
          'JPEG',
          ((is2x2
            ? qrLeft + width / 2 - (titleTextCanvas.height - (textCanvas ? textCanvas.height : 0)) / pixelScale / 2
            : qrLeft + width + textLeft) /
            A4_SIZE.px.width) *
            A4_SIZE.mm.width,
          ((is2x2
            ? qrTop + width + textLeft - titleTextCanvas.height / pixelScale
            : qrTop + width / 2 - (titleTextCanvas.height + (textCanvas ? textCanvas.height : 0)) / pixelScale / 2) /
            A4_SIZE.px.width) *
            A4_SIZE.mm.width,
          (titleTextCanvas.width / pixelScale / A4_SIZE.px.width) * A4_SIZE.mm.width,
          (titleTextCanvas.height / pixelScale / A4_SIZE.px.width) * A4_SIZE.mm.width,
          '',
          'FAST',
          is2x2 ? 270 : 0,
        );
        if (textCanvas) {
          this.doc.addImage(
            textCanvas.toDataURL(),
            'JPEG',
            ((is2x2
              ? qrLeft +
                width / 2 -
                (titleTextCanvas.height - (textCanvas ? textCanvas.height : 0)) / pixelScale / 2 -
                textCanvas.height / pixelScale
              : qrLeft + width + textLeft) /
              A4_SIZE.px.width) *
              A4_SIZE.mm.width,
            ((is2x2
              ? qrTop + width + textLeft - textCanvas.height / pixelScale
              : qrTop +
                width / 2 -
                (titleTextCanvas.height + (textCanvas ? textCanvas.height : 0)) / pixelScale / 2 +
                titleTextCanvas.height / pixelScale) /
              A4_SIZE.px.width) *
              A4_SIZE.mm.width,
            (textCanvas.width / pixelScale / A4_SIZE.px.width) * A4_SIZE.mm.width,
            (textCanvas.height / pixelScale / A4_SIZE.px.width) * A4_SIZE.mm.width,
            '',
            'FAST',
            is2x2 ? 270 : 0,
          );
        }
      }
    }
  }
  render1x1(printData: LabelRecord[]) {
    let textCanvas, textCanvasWidth, textCanvasHeight;
    // renderA4 calls this only for layout 1, which defines both width and secFontSize.
    const { secFontSize, textWidth, width } = this.option as { width: number; secFontSize: number; textWidth?: number };
    const pixelScale = 2;
    const qrdataurl = getQrDataurl(printData[0]!.value, { correctLevel: this.correctLevel || QRErrorCorrectLevel.H });
    const texts = printData[0]!.texts.map(t => t.text);
    const titleTextCanvas = genTextCanvas({
      text: texts[0] ? cutString(texts[0], textWidth || width, secFontSize) : _l('未命名'),
      fontSize: secFontSize,
      color: QR_TEXT_INK,
      width: textWidth || width,
      isCenter: true,
      lineHeight: 1.5,
      pixelScale,
      bolder: true,
    });
    const titleTextCanvasWidth = titleTextCanvas.width / pixelScale;
    const titleTextCanvasHeight = titleTextCanvas.height / pixelScale;

    if (texts.length > 1) {
      textCanvas = genTextCanvas({
        text: texts.slice(1) as string[],
        fontSize: secFontSize,
        color: QR_TEXT_INK,
        width: textWidth || width,
        isCenter: true,
        lineHeight: 1.5,
        pixelScale,
        lineOverEllipsis: true,
      });
      textCanvasWidth = textCanvas.width / pixelScale;
      textCanvasHeight = textCanvas.height / pixelScale;
    }

    this.doc.addImage(
      qrdataurl,
      'JPEG',
      ((A4_SIZE.px.width - width) / 2 / A4_SIZE.px.width) * A4_SIZE.mm.width,
      ((A4_SIZE.px.height - width - 220) / 2 / A4_SIZE.px.height) * A4_SIZE.mm.height,
      (width / A4_SIZE.px.width) * A4_SIZE.mm.width,
      (width / A4_SIZE.px.width) * A4_SIZE.mm.width,
      '',
      'FAST',
    );
    this.doc.addImage(
      titleTextCanvas.toDataURL(),
      'JPEG',
      ((A4_SIZE.px.width - width) / 2 / A4_SIZE.px.width) * A4_SIZE.mm.width,
      (((A4_SIZE.px.height - width - 220) / 2 + 43 + width) / A4_SIZE.px.height) * A4_SIZE.mm.height,
      (titleTextCanvasWidth / A4_SIZE.px.width) * A4_SIZE.mm.width,
      (titleTextCanvasHeight / A4_SIZE.px.width) * A4_SIZE.mm.width,
      '',
      'FAST',
    );
    if (textCanvas) {
      this.doc.addImage(
        textCanvas.toDataURL(),
        'JPEG',
        ((A4_SIZE.px.width - width) / 2 / A4_SIZE.px.width) * A4_SIZE.mm.width,
        (((A4_SIZE.px.height - width - 220) / 2 + 43 + width + titleTextCanvasHeight) / A4_SIZE.px.height) *
          A4_SIZE.mm.height,
        (textCanvasWidth! / A4_SIZE.px.width) * A4_SIZE.mm.width,
        (textCanvasHeight! / A4_SIZE.px.width) * A4_SIZE.mm.width,
        '',
        'FAST',
      );
    }
  }
  openDialog() {
    this.$dialog = document.createElement('div');
    this.$dialog.innerHTML = `
      <div class="previewHeader">
          ${this.worksheetName ? `<div class="worksheetName">${this.worksheetName}</div>` : ''}
        <i class="icon icon-delete closeDialog"></i>
      </div>
      <div class="previewBody flex">
      </div>
    `;
    this.$dialog.classList.add('worksheetRowsQrPreview');
    this.$dialog.querySelector('.closeDialog')?.addEventListener('click', this.closeDialog);
    document.body.appendChild(this.$dialog);
    setTimeout(() => {
      this.$dialog.classList.add('visible');
    }, 100);
    PDFObject.embed(this.doc.output('bloburl'), this.$dialog.querySelector('.previewBody'));
  }

  closeDialog = () => {
    this.$dialog.classList.remove('visible');
    setTimeout(() => {
      this.$dialog.remove();
    }, 400);
  };
}

export default async function (
  { worksheetName, printType, layout, printData, correctLevel, config }: QrPdfOptions = {},
  cb: () => void = () => {},
) {
  console.time('render qr');
  const pdf = new QrPdf({
    ...(worksheetName === undefined ? {} : { worksheetName }),
    ...(printType === undefined ? {} : { printType }),
    ...(layout === undefined ? {} : { layout }),
    ...(printData === undefined ? {} : { printData }),
    ...(correctLevel === undefined ? {} : { correctLevel }),
    ...(config === undefined ? {} : { config }),
  });

  /* 这里原先还有一支 if (pdf.isPdfKit) { this.doc.end(); this.stream.on('finish', ...) }。
     isPdfKit 全仓从来没被赋过值（恒为 undefined），是标签类改由 GeneratingPdf 走 pdfkit 渲染之后留下的死分支；
     里面的 this 在这个模块级函数里是 undefined、stream 也不是 QrPdf 的字段，真走进去会直接抛错。 */
  try {
    await pdf.render();
  } finally {
    console.timeEnd('render qr');
  }
  pdf.openDialog();
  cb();
}
