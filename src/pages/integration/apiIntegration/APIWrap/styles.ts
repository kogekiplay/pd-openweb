import styled from 'styled-components';

export const Wrap = styled.div`
  .maxWidth100 {
    max-width: 100px;
  }
  width: 800px;
  height: 100%;
  position: fixed;
  z-index: 100;
  right: 0;
  top: 0;
  bottom: 0;
  background: var(--color-background-secondary);
  box-shadow: var(--shadow-xl);
  .w150 {
    width: 150px !important;
  }
  .conSetting {
    height: 100%;
    overflow: auto;
  }
  .node,
  .closeBtn {
    height: 35px;
  }
`;
