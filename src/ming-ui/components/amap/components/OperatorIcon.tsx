import { Component, Fragment } from 'react';
import styled from 'styled-components';
import { Icon } from 'ming-ui';

interface OperatorPosition {
  lng: number;
  lat: number;
}

interface OperatorIconProps {
  isMobile?: boolean | undefined;
  onClose?: (() => void) | undefined;
  defaultLocation?: { position?: OperatorPosition | undefined } | undefined;
  setPosition: (lng: number, lat: number) => void;
  setZoom: (direction: 'plus' | 'minus') => void;
}

const ToolbarIconWrap = styled.div<{ isMobile?: boolean; icon?: string }>`
  width: 30px;
  text-align: center;
  right: 10px;
  top: ${({ isMobile, icon }) => (icon === 'gpsFixed' ? (isMobile ? '140px' : '470px') : isMobile ? '180px' : '520px')};
  z-index: 10;
  padding: 6px;
  border-radius: ${props => (props.icon === 'gpsFixed' ? 'var(--radius-circle)' : 'var(--radius-sm)')};
  background: var(--color-background-primary);
  box-shadow: var(--shadow-md);
`;

const CloseIconWrap = styled.div<{ isMobile?: boolean }>`
  right: 10px;
  top: 10px;
  z-index: 10;
  width: ${({ isMobile }) => (isMobile ? '36px' : '28px')};
  height: ${({ isMobile }) => (isMobile ? '36px' : '28px')};
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--radius-circle);
  background: var(--color-background-primary);
  box-shadow: var(--shadow-md);
`;

export default class OperatorIcon extends Component<OperatorIconProps> {
  override render() {
    const { isMobile, onClose, defaultLocation, setPosition, setZoom } = this.props;
    const position = defaultLocation?.position;
    return (
      <Fragment>
        <CloseIconWrap
          isMobile={isMobile}
          className="textTertiary Absolute hoverColorPrimary pointer"
          onClick={onClose}
        >
          <Icon icon="close" className="Font16" />
        </CloseIconWrap>

        {position && (
          <ToolbarIconWrap
            isMobile={isMobile}
            icon="gpsFixed"
            className="textTertiary Absolute hoverColorPrimary pointer flexRow gpsFixedIcon"
            onClick={() => setPosition(position.lng, position.lat)}
          >
            <Icon icon="gps_fixed" className="Font18" />
          </ToolbarIconWrap>
        )}
        {position && (
          <ToolbarIconWrap
            className="textTertiary Absolute pointer flexColumn zoomWrap"
            isMobile={isMobile}
            icon="plusMinus"
          >
            <div className="hoverColorPrimary" onClick={() => setZoom('plus')}>
              <Icon icon="plus" className="Font14" />
            </div>
            <div className="w100 mTop2" style={{ height: 1, border: '1px solid var(--color-border-primary)' }}></div>
            <div className="hoverColorPrimary pTop3" style={{ height: 19 }} onClick={() => setZoom('minus')}>
              <Icon icon="minus" className="Font14" />
            </div>
          </ToolbarIconWrap>
        )}
      </Fragment>
    );
  }
}
