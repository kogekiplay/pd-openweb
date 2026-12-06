import { bool, func, number, shape } from 'prop-types';
import MDMap from 'ming-ui/components/amap/MDMap';
import functionWrap from 'ming-ui/components/FunctionWrap';
import { browserIsMobile } from 'src/utils/common';

import type { WidgetLocation } from './widgetFunctionTypes';
interface MapPickerProps {
  distance?: number | undefined;
  defaultPosition?: WidgetLocation | { x?: number | undefined; y?: number | undefined } | undefined;
  closeAfterSelect?: boolean | undefined;
  onSelect?: ((location: WidgetLocation) => void) | undefined;
  onClose?: (() => void) | undefined;
}

function ShowMap(props: MapPickerProps) {
  const { distance, defaultPosition, closeAfterSelect, onSelect = () => {}, onClose = () => {} } = props;
  return (
    <MDMap
      isMobile={browserIsMobile()}
      distance={distance}
      defaultAddress={defaultPosition}
      onAddressChange={(...args: [WidgetLocation]) => {
        onSelect(...args);
        if (closeAfterSelect) {
          onClose();
        }
      }}
      onClose={onClose}
    />
  );
}

ShowMap.propTypes = {
  distance: number,
  closeAfterSelect: bool,
  defaultPosition: shape({}),
  onSelect: func,
  onClose: func,
};

export default function openMDMap(props: MapPickerProps) {
  functionWrap(ShowMap, props);
}
