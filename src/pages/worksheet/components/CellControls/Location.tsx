import React, { forwardRef, lazy, Suspense, useImperativeHandle } from 'react';
import cx from 'classnames';
import PropTypes from 'prop-types';
import { browserIsMobile } from 'src/utils/common';
import { isKeyBoardInputChar } from 'src/utils/common';
import EditableCellCon from '../EditableCellCon';
import type { ControlAdvancedSetting, FormControl, UpdateCellData } from 'src/utils/controlTypes';

const MDMap = lazy(() => import('ming-ui/components/amap/MDMap'));

interface LocationValue {
  title?: string;
  address?: string;
  x: number | string;
  y: number | string;
}

interface LocationProps {
  className?: string | undefined;
  style?: React.CSSProperties | undefined;
  onClick?: React.MouseEventHandler<HTMLDivElement> | undefined;
  cell: FormControl;
  editable?: boolean;
  isediting?: boolean;
  updateCell: (value: UpdateCellData) => void;
  updateEditingStatus: (editing: boolean) => void;
  onValidate?: (value: string) => void;
}

type LocationHandle = { handleTableKeyDown: (event: React.KeyboardEvent) => void };

function Location(props: LocationProps, ref: React.ForwardedRef<unknown>) {
  const { className, style, cell, editable, updateCell, onClick, updateEditingStatus, onValidate } = props;
  const { enumDefault2, advancedSetting, strDefault } = cell as FormControl & {
    advancedSetting: ControlAdvancedSetting & { allowcustom?: string; distance: string };
  };
  const onlyCanAppUse = (strDefault || '00')[0] === '1';
  const isediting = props.isediting && !onlyCanAppUse;
  let { value } = cell;
  let locationData: LocationValue | undefined;

  try {
    locationData = JSON.parse(value);
  } catch (err) {
    console.log(err);
  }

  const getLocationInfo = () => {
    // Only rendered while the parsed location exists.
    return locationData!.title || locationData!.address
      ? [locationData!.title, locationData!.address].filter(o => o).join(' ')
      : `${locationData!.y}， ${locationData!.x}`;
  };

  useImperativeHandle<unknown, LocationHandle>(ref, () => ({
    handleTableKeyDown(e: React.KeyboardEvent) {
      switch (e.key) {
        case 'Escape':
          updateEditingStatus(false);
          break;
        default:
          if (!isKeyBoardInputChar(e.key)) {
            return;
          }

          updateEditingStatus(true);
          e.stopPropagation();
          break;
      }
    },
  }));

  return (
    <EditableCellCon
      onClick={onClick}
      className={cx(className, { canedit: editable && !onlyCanAppUse })}
      style={style}
      iconName="location"
      iconClassName="dateEditIcon"
      isediting={isediting}
      onIconClick={() => updateEditingStatus(true)}
    >
      <React.Fragment>
        {locationData && (
          <span className="worksheetCellPureString cellControl linelimit ellipsis" title={getLocationInfo()}>
            {getLocationInfo()}
          </span>
        )}
        {isediting && (
          <Suspense fallback={null}>
            <MDMap
              isMobile={browserIsMobile()}
              allowCustom={advancedSetting.allowcustom === '1'}
              distance={enumDefault2 ? parseInt(advancedSetting.distance, 10) : 0}
              defaultAddress={locationData || null}
              onAddressChange={({ lng, lat, address, name }: { name?: string; [key: string]: any }) => {
                const newValue = JSON.stringify({ x: lng, y: lat, address, title: name });
                updateCell({
                  value: newValue,
                });
                // 定位通过地图浮层即时提交，不走输入/失焦校验流程；必填报错后重新定位需主动重新校验，
                // 以清掉持久化在 cellErrors 中的旧错误，否则错误状态不会重置。
                if (typeof onValidate === 'function') {
                  onValidate(newValue);
                }

                updateEditingStatus(false);
              }}
              onClose={() => {
                updateEditingStatus(false);
              }}
            />
          </Suspense>
        )}
      </React.Fragment>
    </EditableCellCon>
  );
}

Location.propTypes = {
  editable: PropTypes.bool,
  isediting: PropTypes.bool,
  className: PropTypes.string,
  style: PropTypes.shape({}),
  cell: PropTypes.shape({}),
  updateCell: PropTypes.func,
  onClick: PropTypes.func,
  updateEditingStatus: PropTypes.func,
  onValidate: PropTypes.func,
};

export default forwardRef(Location);
