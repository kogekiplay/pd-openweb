import 'dom-to-image';
import { saveAs } from 'file-saver';

const domtoimage: { toPng(element: HTMLElement): Promise<string> } = require('dom-to-image');

async function printImage(element: HTMLElement): Promise<HTMLImageElement> {
  const dataUrl = await domtoimage.toPng(element);
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Could not decode a Gantt export image'));
    image.src = dataUrl;
  });
}

function exportElement(selector: string): HTMLElement {
  const element = document.querySelector<HTMLElement>(selector);
  if (!element) throw new Error(`Missing Gantt export element ${selector}`);
  return element;
}

export default async function printGunter(name: string): Promise<boolean> {
  const directoryHeader = exportElement('.gunterDirectoryHeader');
  const groupingScroller = exportElement('.gunterGroupingScroller');
  const chartHeader = exportElement('.gunterChartHeader .headerScroll');
  const chartScroller = exportElement('.gunterChartScroller');
  const canvas = document.createElement('canvas');
  canvas.width = groupingScroller.offsetWidth + chartHeader.offsetWidth;
  canvas.height = directoryHeader.offsetHeight + groupingScroller.offsetHeight;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Could not create the Gantt export canvas');

  const frames = [
    { element: directoryHeader, x: 0, y: 0 },
    { element: groupingScroller, x: 0, y: directoryHeader.offsetHeight },
    { element: chartHeader, x: directoryHeader.offsetWidth, y: 0 },
    { element: chartScroller, x: directoryHeader.offsetWidth, y: chartHeader.offsetHeight },
  ];
  const images = await Promise.all(frames.map(async frame => ({ ...frame, image: await printImage(frame.element) })));
  for (const { element, image, x, y } of images) {
    context.drawImage(image, x, y, element.offsetWidth, element.offsetHeight);
  }

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(value => {
      if (value) resolve(value);
      else reject(new Error('Could not encode the Gantt export canvas'));
    });
  });
  saveAs(blob, name);
  // FileSaver dispatches the download asynchronously in browsers that support the download attribute.
  await new Promise<void>(resolve => setTimeout(resolve, 1000));
  window.close();
  return false;
}
