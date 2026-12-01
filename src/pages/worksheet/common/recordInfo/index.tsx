import React from 'react';
import { createRoot } from 'react-dom/client';
import _ from 'lodash';
import { StyleSheetManager } from 'styled-components';
import shouldForwardProp from 'src/common/shouldForwardProp';
import { currentThemeSeed } from 'src/common/theme/applyThemeVars';
import { hasStandaloneRootWrapper, wrapStandaloneRootTree } from 'src/common/theme/standaloneRootHost';
import RecordInfo from './RecordInfoWrapper';

export default class Record extends React.Component<any, any> {
  override shouldComponentUpdate(nextProps) {
    return this.props.recordId !== nextProps.recordId;
  }
  override render() {
    return <RecordInfo {...this.props} />;
  }
}

export function openRecordInfo(props) {
  const div = document.createElement('div');

  document.body.appendChild(div);

  const root = createRoot(div);
  let destroyed = false;

  function destory() {
    if (destroyed) {
      return;
    }

    destroyed = true;
    if (_.isFunction(props.onClose)) {
      props.onClose();
    }

    root.unmount();
    if (div.parentNode) {
      div.parentNode.removeChild(div);
    }
  }

  if (!hasStandaloneRootWrapper()) {
    root.render(<RecordInfo visible {...props} hideRecordInfo={destory} />);
    return;
  }

  const snapshotSeed = props.appColor || currentThemeSeed();
  const content = (
    <StyleSheetManager shouldForwardProp={shouldForwardProp}>
      <RecordInfo visible {...props} hideRecordInfo={destory} />
    </StyleSheetManager>
  );
  root.render(wrapStandaloneRootTree(content, snapshotSeed));
}
