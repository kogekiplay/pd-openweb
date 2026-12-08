import { Component } from 'react';
import type { ComponentType, CSSProperties } from 'react';
import { shallowEqual } from 'react-redux';
import type { LayoutItem, LegacyReactGridLayoutProps } from 'react-grid-layout/legacy';

interface WidthProps {
  sheetListVisible?: boolean | undefined;
  isFullscreen?: boolean | undefined;
  layoutType?: string | undefined;
  className?: string | undefined;
  style?: CSSProperties | undefined;
}

type ResizeStop = NonNullable<LegacyReactGridLayoutProps['onResizeStop']>;
type ResizeStopTail = Parameters<ResizeStop> extends [unknown, ...infer Tail] ? Tail : never;
type LegacyLayoutItem = Omit<LayoutItem, 'i'> & { i?: string | undefined };
type WidthProviderProps<P> = WidthProps &
  ('onResizeStop' extends keyof P
    ? Omit<P, 'onResizeStop'> & {
        onResizeStop?: ((layout: readonly LegacyLayoutItem[], ...args: ResizeStopTail) => void) | undefined;
      }
    : P);

export default function widthProvider<P extends WidthProps>(GridOutComponent: ComponentType<P & { width: number }>) {
  return class WidthProvider extends Component<WidthProviderProps<P>, { width: number; ready: boolean }> {
    declare wrapEl: Element | null;
    declare resizeObserver: ResizeObserver | undefined;

    override state = {
      width: 1280,
      ready: false,
    };
    mounted = false;
    widthTimer?: ReturnType<typeof setTimeout>;
    fullscreenTimer?: ReturnType<typeof setTimeout>;

    override componentDidMount() {
      this.mounted = true;
      this.wrapEl = document.querySelector('.CustomPageContentWrap .content');
      if (this.wrapEl) {
        this.resizeObserver = new ResizeObserver(() => {
          this.onWindowResize();
        });
        this.resizeObserver.observe(this.wrapEl);
      }

      window.customPageWindowResize = this.onWindowResize;
      this.onWindowResize();
    }

    override componentDidUpdate(prevProps: WidthProviderProps<P>) {
      if (!shallowEqual(prevProps, this.props)) {
        if (this.props['sheetListVisible'] !== prevProps.sheetListVisible) {
          // 增减左侧列表展开收起之间的宽度差值
          const width = this.props['sheetListVisible'] ? -176 : 176;
          const countryLayerChart = document.querySelector('.countryLayerChart');

          if (countryLayerChart) {
            clearTimeout(this.widthTimer);
            this.widthTimer = setTimeout(() => this.onWindowResize(width), 0);
          } else {
            this.onWindowResize(width);
          }
        }

        if (prevProps.isFullscreen !== this.props['isFullscreen'] && !this.props['isFullscreen']) {
          clearTimeout(this.fullscreenTimer);
          this.fullscreenTimer = setTimeout(() => {
            this.onWindowResize();
          }, 100);
        }
      }
    }

    override componentWillUnmount() {
      this.mounted = false;
      clearTimeout(this.widthTimer);
      clearTimeout(this.fullscreenTimer);
      if (window.customPageWindowResize === this.onWindowResize) delete window.customPageWindowResize;
      this.resizeObserver && this.resizeObserver.disconnect();
    }

    onWindowResize = (width?: number) => {
      if (!this.mounted) return;
      const { layoutType } = this.props;
      const node =
        layoutType === 'mobile'
          ? document.querySelector('.customPageContentWrap .layout')
          : document.querySelector('#componentsWrap .componentsWrap>.layout');

      if (node instanceof HTMLElement) {
        const nextWidth = typeof width === 'number' ? node.offsetWidth + width : node.offsetWidth;

        if (nextWidth !== this.state.width || !this.state.ready) {
          this.setState({ width: nextWidth, ready: true });
        }
      } else if (!this.state.ready) {
        this.setState({ ready: true });
      }
    };
    override render() {
      const { ready, ...state } = this.state;

      if (!ready) {
        return <div className={this.props['className']} style={this.props['style']} />;
      }

      return <GridOutComponent {...(this.props as P)} {...state} />;
    }
  };
}
