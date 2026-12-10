import { Component } from 'react';
import type JsBarcode from 'jsbarcode';

interface BarcodeProps {
  value?: string | undefined;
  renderer?: 'svg' | 'canvas' | 'img' | undefined;
  format?: string | undefined;
  width?: number | undefined;
  height?: number | undefined;
  displayValue?: boolean | undefined;
  textAlign?: string | undefined;
  textPosition?: string | undefined;
  textMargin?: number | undefined;
  fontSize?: number | undefined;
  background?: string | undefined;
  lineColor?: string | undefined;
  margin?: number | undefined;
  marginTop?: number | undefined;
  marginBottom?: number | undefined;
  renderWidth?: number | undefined;
}

type BarcodeElement = SVGSVGElement | HTMLCanvasElement | HTMLImageElement | null;

interface BarcodeState {
  drawBarcode?: typeof JsBarcode;
}

export default class Barcode extends Component<BarcodeProps, BarcodeState> {
  declare barcode: BarcodeElement;
  override state: BarcodeState = {};
  private mounted = false;

  static defaultProps = {
    format: 'CODE128',
    renderer: 'svg',
    width: 2,
    height: 100,
    displayValue: true,
    textAlign: 'center',
    textPosition: 'bottom',
    textMargin: 5,
    fontSize: 15,
    margin: 10,
    marginTop: 0,
    renderWidth: 160,
  };

  constructor(props: BarcodeProps) {
    super(props);
    this.update = this.update.bind(this);
  }

  override componentDidMount() {
    this.mounted = true;
    if (this.props.renderWidth && this.barcode) {
      (this.barcode as unknown as { width: number }).width = this.props.renderWidth;
    }

    void import('jsbarcode').then(
      ({ default: drawBarcode }) => {
        if (this.mounted) this.setState({ drawBarcode });
      },
      (error: unknown) => {
        if (this.mounted) console.error('Unable to load jsbarcode', error);
      },
    );
  }

  override componentDidUpdate() {
    this.update();
  }

  override componentWillUnmount() {
    this.mounted = false;
  }

  handleBarcode = (r: BarcodeElement) => {
    this.barcode = r;
  };

  update() {
    const { drawBarcode } = this.state;
    if (!drawBarcode || !this.barcode) return;

    const {
      value,
      format,
      width,
      height,
      displayValue,
      textAlign,
      textPosition,
      textMargin,
      fontSize,
      background,
      margin,
      lineColor,
      marginBottom,
    } = this.props;

    drawBarcode(this.barcode, value || '', {
      format,
      width,
      height,
      displayValue,
      textAlign,
      textPosition,
      textMargin,
      fontSize,
      ...(background !== undefined ? { background } : {}),
      margin,
      ...(lineColor !== undefined ? { lineColor } : {}),
      marginBottom,
    } as JsBarcode.Options);
  }

  override render() {
    const { renderer } = this.props;

    if (renderer === 'svg') {
      return <svg ref={this.handleBarcode} />;
    } else if (renderer === 'canvas') {
      return <canvas ref={this.handleBarcode} />;
    } else if (renderer === 'img') {
      return <img ref={this.handleBarcode} alt="" />;
    }
    return undefined;
  }
}
