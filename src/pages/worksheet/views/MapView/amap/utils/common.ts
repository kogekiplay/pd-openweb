type PointTuple = readonly [number, number];
type LngLat = { getLng: () => number; getLat: () => number };
type Pixel = { getX: () => number; getY: () => number };
type MapSize = { getWidth: () => number; getHeight: () => number };

const hasWindow = typeof window !== 'undefined';

/*
 * [lng, lat]
 * {lng, lat}
 * {longitude, latitude}
 */
export const getAMapPosition = (pos: PointTuple | { lng: number; lat: number } | { longitude: number; latitude: number } | LngLat | null | undefined) => {
  if (!pos) {
    return pos;
  }

  // 高德原生 AMap.LngLat 类
  if ('getLng' in pos && 'getLat' in pos) {
    return pos;
  }

  let lng = 0;
  let lat = 0;

  if ({}.toString.call(pos) === '[object Array]') {
    lng = (pos as PointTuple)[0];
    lat = (pos as PointTuple)[1];
  } else if ('lng' in pos && 'lat' in pos) {
    lng = pos.lng;
    lat = pos.lat;
  } else if ('longitude' in pos && 'latitude' in pos) {
    lng = pos.longitude;
    lat = pos.latitude;
  }

  return hasWindow ? new AMap.LngLat(lng, lat) : null;
};

export const getAMapPixel = (ofst: PointTuple | Pixel | null | undefined) => {
  if (!ofst) {
    return ofst;
  }

  if ('getX' in ofst && 'getY' in ofst) {
    return ofst;
  }

  let x = 0;
  let y = 0;

  if ({}.toString.call(ofst) === '[object Array]') {
    x = (ofst as PointTuple)[0];
    y = (ofst as PointTuple)[1];
  }

  return hasWindow ? new window.AMap.Pixel(x, y) : null;
};

export const getAMapSize = (size: { width: number; height: number } | MapSize | null | undefined) => {
  if (!size) {
    return size;
  }

  if ('getWidth' in size) {
    return size;
  }

  return hasWindow ? new window.AMap.Size(size.width, size.height) : null;
};

export const isFun = (arg: unknown) => {
  return !!arg && typeof arg === 'function';
};

export const toCapitalString = (str: string) => {
  return str[0]!.toUpperCase() + str.slice(1, str.length);
};

export default {
  getAMapPosition,
  getAMapPixel,
  getAMapSize,
  isFun,
  toCapitalString,
};
