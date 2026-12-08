import React from 'react';
import _ from 'lodash';
import { StyleSheetManager } from 'styled-components';
import shouldForwardProp from 'src/common/shouldForwardProp';
import createRootWithAntdConfig from 'src/common/theme/createRootWithAntdConfig';
import RecordInfo from './RecordInfoWrapper';

interface RecordInfoProps {
  recordId?: string | undefined;
  appColor?: string | null | undefined;
  onClose?: (() => void) | undefined;
  [key: string]: unknown;
}

export default class Record extends React.Component<RecordInfoProps> {
  override shouldComponentUpdate(nextProps: RecordInfoProps) {
    return this.props.recordId !== nextProps.recordId;
  }
  override render() {
    return <RecordInfo {...this.props} />;
  }
}

export function openRecordInfo(props: RecordInfoProps) {
  const div = document.createElement('div');

  document.body.appendChild(div);

  const root = createRootWithAntdConfig(div, props.appColor ? { seed: props.appColor } : undefined);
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

  root.render(
    <StyleSheetManager shouldForwardProp={shouldForwardProp}>
      <RecordInfo visible {...props} hideRecordInfo={destory} />
    </StyleSheetManager>,
  );
}
