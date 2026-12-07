import React from 'react';
import styled from 'styled-components';
import functionWrap from 'ming-ui/components/FunctionWrap';
import PrintQrBarCode from './PrintQrBarCode';

const FullScreenCon = styled.div`
  position: fixed;
  width: 100%;
  height: 100vh;
  height: 100dvh;
  top: 0;
  left: 0;
  z-index: 1000;
  background: var(--color-background-primary);
`;

function FullScreen(props: Partial<React.ComponentProps<typeof PrintQrBarCode>> & { zIndex?: number } = {}) {
  return (
    <FullScreenCon style={props.zIndex ? { zIndex: props.zIndex } : {}}>
      <PrintQrBarCode {...props} />
    </FullScreenCon>
  );
}

export default PrintQrBarCode;
export const printQrBarCode = (props: Parameters<typeof functionWrap>[1]) => functionWrap(FullScreen, props);
