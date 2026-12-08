import React from 'react';
import PropTypes from 'prop-types';
import { getAMapPixel, isFun, toCapitalString } from './utils/common';
import log from './utils/log';
import { MarkerAllProps, MarkerConfigurableProps, renderMarkerComponent, unmountMarkerContent } from './utils/markerUtils';

class Marker extends React.Component<any, any> {
  declare contentWrapper: HTMLDivElement | undefined;

  static override propTypes = {
    map: PropTypes.object,
    element: HTMLDivElement,
    marker: PropTypes.object,
    contentWrapper: HTMLElement,
  };

  constructor(props) {
    super(props);
    if (typeof window !== 'undefined') {
      if (!props.__map__) {
        log.warning('MAP_INSTANCE_REQUIRED');
      } else {
        this.map = props.__map__;
        this.element = this.map.getContainer();
        this.createMarker(props);
      }
    }
  }

  override shouldComponentUpdate(nextProps) {
    if (this.map) {
      this.refreshMarkerLayout(nextProps);
    }

    return false;
  }

  override componentDidMount() {
    if (this.map) {
      this.setChildComponent(this.props);
    }
  }

  createMarker(props) {
    const options = this.buildCreateOptions(props);
    const marker = new window.AMap.Marker(options);
    this.marker = marker;
    const events = this.exposeMarkerInstance(props);
    events && this.bindMarkerEvents(events);

    marker.render = (component: Parameters<typeof renderMarkerComponent>[0]) => renderMarkerComponent(component, marker);

    this.setMarkerLayout(props);
  }

  // 在创建实例时根据传入配置，设置初始化选项
  buildCreateOptions(props) {
    let opts: Record<string, any> = {};
    MarkerAllProps.forEach(key => {
      if (key in props) {
        opts[key] = this.getSetterParam(key, props[key]);
      }
    });
    opts.map = this.map;
    return opts;
  }

  // 初始化标记的外观
  setMarkerLayout(props) {
    if ('render' in props || 'children' in props) {
      this.createContentWrapper();
      if ('className' in props && props.className) {
        // https://github.com/ElemeFE/react-amap/issues/40
        this.contentWrapper.className = props.className;
      }
    }
  }

  createContentWrapper() {
    this.contentWrapper = document.createElement('div');
    this.marker.setContent(this.contentWrapper);
  }

  setChildComponent(props) {
    const { contentWrapper, marker } = this;
    if (contentWrapper) {
      if ('className' in props && props.className) {
        // https://github.com/ElemeFE/react-amap/issues/40
        contentWrapper.className = props.className;
      }

      if ('render' in props) {
        renderMarkerComponent(props.render, marker, contentWrapper);
      } else if ('children' in props) {
        renderMarkerComponent(props.children, marker, contentWrapper);
      }
    }
  }

  refreshMarkerLayout(nextProps) {
    MarkerConfigurableProps.forEach(key => {
      // 必须确定属性改变才进行刷新
      if (this.props[key] !== nextProps[key]) {
        if (key === 'visible') {
          if (nextProps[key]) {
            this.marker.show();
          } else {
            this.marker.hide();
          }
        } else {
          const setterName = this.getSetterName(key);
          const param = this.getSetterParam(key, nextProps[key]);
          this.marker[setterName](param);
        }
      }
    });
    this.setChildComponent(nextProps);
  }

  getSetterParam(key: string, val) {
    if (MarkerAllProps.indexOf(key) === -1) {
      return null;
    }

    // if (key === 'position') {
    //   return getAMapPosition(val);
    // }
    if (key === 'offset') {
      return getAMapPixel(val);
    }

    return val;
  }

  // 获取设置属性的方法
  getSetterName(key: string) {
    switch (key) {
      case 'zIndex':
        return 'setzIndex';
      default:
        return `set${toCapitalString(key)}`;
    }
  }

  exposeMarkerInstance(props) {
    if ('events' in props && props.events) {
      const events = props.events;

      if (isFun(events.created)) {
        events.created(this.marker);
      }

      delete events.created;
      return events;
    }

    return false;
  }

  bindMarkerEvents(events) {
    const list = Object.keys(events);
    list.length &&
      list.forEach(evName => {
        this.marker.on(evName, e => {
          events[evName](e, e.target);
        });
      });
  }

  override render() {
    return null;
  }

  override componentWillUnmount() {
    const marker = this.marker;
    if (!marker) return;
    unmountMarkerContent(marker);
    this.contentWrapper = undefined;
    marker.hide();
    this.map.remove(marker);
    delete this.marker;
  }
}

export default Marker;
