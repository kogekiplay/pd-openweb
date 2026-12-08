import createRootWithAntdConfig from 'src/common/theme/createRootWithAntdConfig';
import { getAMapPixel, getAMapPosition } from './common';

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

interface RenderableMarker {
  getExtData(): unknown;
  getContent(): unknown;
}

type MarkerRoot = { container: Element; root: ReturnType<typeof createRootWithAntdConfig> };
const markerRoots = new WeakMap<RenderableMarker, MarkerRoot>();

export function unmountMarkerContent(marker: RenderableMarker): void {
  const entry = markerRoots.get(marker);
  if (!entry) return;
  markerRoots.delete(marker);
  queueMicrotask(() => entry.root.unmount());
}

export function renderMarkerComponent(
  component: React.ReactNode | ((data: unknown) => React.ReactNode),
  marker: RenderableMarker,
  container = marker.getContent(),
) {
  let entry = markerRoots.get(marker);
  if (entry && entry.container !== container) {
    unmountMarkerContent(marker);
    entry = undefined;
  }
  if (!(container instanceof Element)) return;
  const child = typeof component === 'function' ? component(marker.getExtData()) : component;
  if (!entry) {
    entry = { container, root: createRootWithAntdConfig(container) };
    markerRoots.set(marker, entry);
  }

  entry.root.render(<div>{child}</div>);
}
