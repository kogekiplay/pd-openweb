import { memo } from 'react';
import styled from 'styled-components';
import { Icon } from 'ming-ui';

const ToolBarWrap = styled.div`
  position: absolute;
  right: 20px;
  bottom: 20px;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  .boxShadow {
    box-shadow: var(--shadow-md);
  }
  .zoomBox {
    display: flex;
    flex-direction: column;
    align-items: center;
    margin-top: var(--space-4);
    border-radius: var(--radius-md);
    border: 1px solid var(--color-border-primary);
    background: var(--color-background-card);
    overflow: hidden;
  }
  .separator {
    width: 70%;
    height: 1px;
    background-color: var(--color-border-secondary);
  }
`;

const ToolbarIconWrap = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  padding: 6px;
  background: var(--color-background-card);
  border: 1px solid var(--color-border-primary);
  border-radius: var(--radius-md);
  cursor: pointer;
  color: var(--color-text-secondary);
  .zoomBox & {
    border: none;
    border-radius: 0;
  }
`;

const ToolBar = (props: { setMapCenter: () => void; handleZoom: (change: number) => void }) => {
  const { setMapCenter, handleZoom } = props;

  return (
    <ToolBarWrap className="mapViewToolBar">
      <ToolbarIconWrap className="boxShadow mapViewToolBtn" onClick={setMapCenter}>
        <Icon icon="gps_fixed" className="Font18" />
      </ToolbarIconWrap>
      <div className="boxShadow zoomBox">
        <ToolbarIconWrap className="mapViewToolBtn" onClick={() => handleZoom(1)}>
          <Icon icon="plus" className="Font14" />
        </ToolbarIconWrap>
        <div className="separator"></div>
        <ToolbarIconWrap className="mapViewToolBtn" onClick={() => handleZoom(-1)}>
          <Icon icon="minus" className="Font14" />
        </ToolbarIconWrap>
      </div>
    </ToolBarWrap>
  );
};

export default memo(ToolBar);
