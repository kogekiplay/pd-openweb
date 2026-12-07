import { createRoot } from 'react-dom/client';
import { getAMapPixel, getAMapPosition } from './common';
import { isFun } from './common.js';

export const MarkerConfigurableProps = [
  'position',
  'offset',
  'icon',
  'content',
  'draggable',
  'visible',
  'zIndex',
  'angle',
  'animation',
  'shadow',
  'title',
  'clickable',
  'extData',
  'label',
];

export const MarkerAllProps = MarkerConfigurableProps.concat([
  'topWhenClick',
  'bubble',
  'raiseOnDrag',
  'cursor',
  'autoRotation',
  'shape',
]);

export const getPropValue = (key: string, value: unknown) => {
  if (MarkerAllProps.indexOf(key) === -1) {
    return null;
  }

  if (key === 'position') {
    return getAMapPosition(value as Parameters<typeof getAMapPosition>[0]);
  } else if (key === 'offset') {
    return getAMapPixel(value as Parameters<typeof getAMapPixel>[0]);
  }

  return value;
};

export const renderMarkerComponent = (component: React.ReactNode | ((data: unknown) => React.ReactNode), marker: {
  getExtData(): unknown;
  getContent(): unknown;
}) => {
  let child = component;

  if (isFun(component)) {
    const extData = marker.getExtData();
    child = (component as (data: unknown) => React.ReactNode)(extData);
  }

  const root = createRoot(marker.getContent() as Parameters<typeof createRoot>[0]);

  root.render(<div>{child as React.ReactNode}</div>);
};
