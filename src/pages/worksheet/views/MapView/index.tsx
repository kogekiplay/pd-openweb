import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { connect } from 'react-redux';
import { bindActionCreators } from 'redux';
import { DndProvider } from 'react-dnd';
import { HTML5Backend } from 'react-dnd-html5-backend';
import _ from 'lodash';
import styled, { keyframes } from 'styled-components';
import { v4 as uuidv4 } from 'uuid';
import { Icon, LoadDiv } from 'ming-ui';
import { RecordInfoModal } from 'mobile/Record';
import addRecord from 'worksheet/common/newRecord/addRecord';
import useButtonStatusOfRows from 'worksheet/hooks/useButtonStatusOfRows';
import { getIconByType, toEditWidgetPage } from 'src/pages/widgetConfig/util';
import * as baseAction from 'src/pages/worksheet/redux/actions';
import * as viewActions from 'src/pages/worksheet/redux/actions/mapView';
import * as navFilterActions from 'src/pages/worksheet/redux/actions/navFilter';
import { setSysWorkflowTimeControlFormat } from 'src/pages/worksheet/views/CalendarView/util.js';
import type { RootState } from 'src/redux/types';
import { browserIsMobile } from 'src/utils/common';
import { getMapConfig } from 'src/utils/control';
import type { FormControl } from 'src/utils/controlTypes';
import {
  filterButtonBySheetSwitchPermit,
  getSheetOperateButtonIds,
  getSheetOperatesButtons,
} from 'src/utils/worksheet';
import { updateWorksheetControls } from '../../redux/actions';
import SelectField from '../components/SelectField';
import { filterAndFormatterControls, isDisabledCreate } from '../util';
import Map from './amap/Map';
import PinMarker from './components/PinMarker';
import ToolBar from './components/ToolBar';
import GMap, { type GoogleMapHandle } from './GMap/GMap';
import { calculatePoleCenter, calculateZoomLevel, parseRecord } from './utils';

const DEFAULT_MAP_ZOOM = 5;

const getValidMapNumber = (value: unknown): number | undefined => {
  if (typeof value !== 'number' && (typeof value !== 'string' || !value.trim())) return undefined;

  const number = Number(value);
  return _.isFinite(number) ? number : undefined;
};

const getValidMapPosition = (position: { x?: unknown; y?: unknown } | null | undefined) => {
  const coordinates = [position?.x, position?.y].map(getValidMapNumber);
  return coordinates.every(value => value !== undefined) ? coordinates : undefined;
};

const getMapZoomStorageKey = (viewId: string) => `mapViewZoom-${viewId}`;

const getLocalMapZoom = (viewId: string) => {
  if (!viewId) return undefined;

  return getValidMapNumber(localStorage.getItem(getMapZoomStorageKey(viewId)));
};

const Con = styled.div`
  position: relative;
  height: 100%;
  display: flex;
`;

const NewRecordBtn = styled.div`
  position: absolute;
  z-index: 1;
  align-items: center;
  justify-content: center;
  padding: 0 18px;
  min-width: 80px;
  height: 30px;
  border-radius: var(--radius-pill);
  cursor: pointer;
  white-space: nowrap;
  background-color: var(--app-primary-color, var(--color-primary-solid));
  ${({ clickLnglat }) => !clickLnglat && 'display: none;'}
  .icon {
    font-size: var(--font-sm);
    margin-right: 5px;
  }
`;

const rippleAnimation = keyframes`
  0% {
    transform: translate(-50%, -50%) scale(0.25);
    opacity: 0.4;
  }
  100% {
    transform: translate(-50%, -50%) scale(1);
    opacity: 0;
  }
`;

export const Ripple = styled.div`
  position: absolute;
  width: 32px;
  height: 32px;
  background: var(--color-overlay-ink);
  border-radius: 50%;
  pointer-events: none;

  transform: translate(-50%, -50%) scale(0);
  opacity: 0;

  &.active {
    animation: ${rippleAnimation} 1000ms ease-out;
  }
`;

function MapView(props: ApiPayload) {
  const {
    appId,
    mapView,
    sheetSwitchPermit,
    controls,
    isCharge,
    view,
    viewId,
    initMapViewData,
    setViewConfigVisible,
    saveView,
    worksheetInfo,
    groupId,
    appPkg,
    sheetButtons,
    printList,
  }: { controls: FormControl[]; [key: string]: any } = props;
  const viewControl = view.viewControl;
  const coverCid = view.coverCid;
  const viewAdvancedSettingData = _.get(view, 'advancedSetting');
  const viewAdvancedSetting = useMemo(() => viewAdvancedSettingData || {}, [viewAdvancedSettingData]);
  const mapLocationSetting = viewAdvancedSetting.maplocation;
  const mapLocation = useMemo(() => safeParse(mapLocationSetting) || {}, [mapLocationSetting]);
  const viewMapSettingKey = useMemo(
    () =>
      JSON.stringify({
        viewControl,
        coverCid,
        advancedSetting: {
          ..._.omit(viewAdvancedSetting, 'maplocation'),
          maplocation: JSON.stringify(_.omit(mapLocation, 'zoom')),
        },
      }),
    [viewControl, coverCid, viewAdvancedSetting, mapLocation],
  );
  const { mapViewState, refreshMap } = mapView;
  const { entityName, advancedSetting = {} } = worksheetInfo;
  const isMobile = browserIsMobile();
  const isGoogle = !!getMapConfig();

  const conRef = useRef<HTMLDivElement>(null);
  const aMapRef = useRef<any>(undefined);
  const gMapRef = useRef<GoogleMapHandle | null>(null);
  const newRecordBtnRef = useRef<HTMLDivElement>(null);
  const rippleRef = useRef<HTMLDivElement>(null);
  // 记住"这次 zoom 变化是我们自己触发的"，下一次回调据此跳过
  const ignoreNextZoomChangeRef = useRef<number | undefined>(undefined);
  const [zoom, setZoom] = useState(getLocalMapZoom(viewId) ?? getValidMapNumber(mapLocation.zoom) ?? DEFAULT_MAP_ZOOM);
  const [center, setCenter] = useState([116.4, 39.9]);
  const [originalCenter, setOriginalCenter] = useState([116.4, 39.9]);
  const [markers, setMarkers] = useState<ReturnType<typeof parseRecord>[]>([]);
  const [mapViewConfig, setMapViewConfig] = useState<Parameters<typeof parseRecord>[1] & {
    loadNum?: number; showtitle?: string | undefined; viewtitle?: string | undefined; titleId?: string | undefined;
    abstract?: string | undefined; tagcolorid?: string | undefined; tagType?: string | undefined;
  }>({});
  const [recordInfoRowId, setRecordInfoRowId] = useState(null);
  const [mobileCloseCard, setMobileCloseCard] = useState<number | boolean>(0);
  const [isCurrentPosition, setIsCurrentPosition] = useState(false);
  const [clickLnglat, setClickLnglat] = useState<{ lng: number; lat: number } | null>(null);
  const [mapControl, setMapControl] = useState<FormControl | undefined>({});
  const mapViewRequest = useRef<string | null>(null);
  const mapViewConfigRef = useRef(mapViewConfig);

  const resetAddRecordBtn = useCallback(() => {
    const button = newRecordBtnRef.current;
    if (!button) return;
    button.style.display = 'none';
  }, []);

  const saveMapZoom = useMemo(
    () =>
      _.debounce(nextZoom => {
        const validZoom = getValidMapNumber(nextZoom);

        if (_.isUndefined(validZoom) || validZoom === getLocalMapZoom(viewId)) return;

        safeLocalStorageSetItem(getMapZoomStorageKey(viewId), String(validZoom));
      }, 500),
    [viewId],
  );

  useEffect(() => {
    return () => saveMapZoom.cancel();
  }, [saveMapZoom]);

  useEffect(() => {
    mapViewConfigRef.current = mapViewConfig;
  }, [mapViewConfig]);

  const handleZoomChange = (nextZoom: unknown) => {
    const validZoom = getValidMapNumber(nextZoom);

    if (_.isUndefined(validZoom)) return;
    setZoom(validZoom);

    if (ignoreNextZoomChangeRef.current === validZoom) {
      ignoreNextZoomChangeRef.current = undefined;
      return;
    }

    saveMapZoom(validZoom);
  };

  // 获取所有记录 ID
  const allRecordIds = useMemo(() => {
    return mapView.mapViewData.map((item: { rowid?: ApiPayload }) => item.rowid).filter(Boolean);
  }, [mapView.mapViewData]);

  // 获取操作按钮
  const operateButtons = useMemo(() => {
    let buttons = getSheetOperatesButtons(view, { buttons: sheetButtons, printList });
    buttons = filterButtonBySheetSwitchPermit(buttons, sheetSwitchPermit, viewId);
    return buttons;
  }, [view, sheetButtons, printList, sheetSwitchPermit, viewId]);

  // 获取按钮 ID
  const btnIds = useMemo(() => getSheetOperateButtonIds(operateButtons), [operateButtons]);

  // 获取按钮状态
  const { buttonsCheckStatus } = (useButtonStatusOfRows as (sheetId: string, rowIds: string[], buttonIds: string[]) => ReturnType<typeof useButtonStatusOfRows>)(worksheetInfo.worksheetId, allRecordIds, btnIds);

  const handleRefresh = () => {
    initMapViewData(undefined, true, mapViewRequest.current);
    resetAddRecordBtn();
  };

  const init = useCallback(() => {
    if (!viewId || !viewControl) return;

    const { showtitle, viewtitle } = mapViewConfigRef.current;
    const mapControl = controls.find((l: FormControl) => l.controlId === viewControl);
    setMapControl(mapControl);
    setMapViewConfig({
      positionId: viewControl,
      loadNum: 1000,
      titleId: viewAdvancedSetting.viewtitle
        ? viewAdvancedSetting.viewtitle
        : (controls.find((l: FormControl) => l.attribute === 1) || {}).controlId,
      abstract: viewAdvancedSetting.abstract,
      coverId: coverCid,
      tagcolorid: viewAdvancedSetting.tagcolorid,
      tagType: viewAdvancedSetting.tagType,
      showtitle: viewAdvancedSetting.showtitle,
      viewtitle: viewAdvancedSetting.viewtitle,
    });
    initMapViewData(
      undefined,
      showtitle !== viewAdvancedSetting.showtitle || viewtitle !== viewAdvancedSetting.viewtitle,
      mapViewRequest.current,
    );
    resetAddRecordBtn();
  }, [controls, coverCid, initMapViewData, resetAddRecordBtn, viewAdvancedSetting, viewControl, viewId]);

  useEffect(() => {
    if (!mapViewRequest.current) mapViewRequest.current = uuidv4();
  }, []);

  useEffect(() => {
    init();
  }, [init, viewMapSettingKey]);

  useEffect(() => {
    if (!viewId || !viewControl || !mapViewState.searchData) return;

    const coordinate = parseRecord(mapViewState.searchData, mapViewConfig, controls);
    const nextCenter = getValidMapPosition(coordinate.position);
    if (!nextCenter) return;

    setIsCurrentPosition(false);
    setCenter(nextCenter);
    resetAddRecordBtn();
  }, [controls, mapViewConfig, mapViewState.searchData, resetAddRecordBtn, viewControl, viewId]);

  useEffect(() => {
    if (conRef.current) {
      resetAddRecordBtn();
      const size = {
        width: conRef.current.clientWidth,
        height: conRef.current.clientHeight,
      };
      const parsedData = mapView.mapViewData
        .map((r: ApiPayload) => parseRecord(r, mapViewConfig, controls))
        .filter((d: { position?: ApiPayload }) => !_.isEmpty(d.position));
      const coordinates = parsedData.map((c: { position?: ApiPayload }) => [c.position.y, c.position.x]);
      const savedZoom = getLocalMapZoom(viewId) ?? getValidMapNumber(mapLocation.zoom);
      const newZoom =
        savedZoom ??
        (getValidMapNumber(calculateZoomLevel(coordinates, size.width, size.height, 1)) || DEFAULT_MAP_ZOOM);

      ignoreNextZoomChangeRef.current = newZoom;
      setMarkers(parsedData);
      setZoom(newZoom);

      const { type, location = 1, value } = mapLocation;
      const mapLocationValue = safeParse(value) || {};
      let newCenter: number[] | undefined = [];
      const isSpecified = Number(type) === 2;

      // 是否开启固定位置
      if (isSpecified) {
        if (Number(location) === 1 && value) {
          // 指定位置
          newCenter = getValidMapPosition(mapLocationValue);
          setIsCurrentPosition(false);
        } else {
          // 当前位置
          setIsCurrentPosition(true);
          return;
        }
      } else {
        newCenter = calculatePoleCenter(coordinates);
        setIsCurrentPosition(false);
      }

      const curCenter = newCenter?.length ? (isSpecified ? newCenter : newCenter.reverse()) : [116.4, 39.9];
      setCenter(curCenter);
      setOriginalCenter(curCenter);
    }
  }, [controls, mapLocation, mapView.mapViewData, mapViewConfig, resetAddRecordBtn, viewId]);

  const handleSelectField = (obj: ApiPayload) => {
    if (!isCharge) return;
    const nextView = { ...view, ...obj };
    setViewConfigVisible(true);
    saveView(viewId, nextView, () => {
      initMapViewData(nextView);
    });
    resetAddRecordBtn();
  };

  const handleZoom = (step: number) => {
    resetAddRecordBtn();

    if (isGoogle) {
      gMapRef.current?.zoomByStep(step);
      return;
    }

    aMapRef.current?.zoomByStep(step);
  };

  const setMapCenter = () => {
    resetAddRecordBtn();

    if (isGoogle) {
      gMapRef.current?.moveCenter(originalCenter);
      return;
    }

    aMapRef.current?.moveCenter(originalCenter);
  };

  const isShowAddRecord = () => {
    const { allowAdd } = worksheetInfo;
    return allowAdd && !isDisabledCreate(sheetSwitchPermit);
  };

  const getLatLngOnClick = ({ left, top, lnglat }: { left?: ApiPayload; top?: ApiPayload; lnglat?: ApiPayload }) => {
    if (!isShowAddRecord()) return;

    const button = newRecordBtnRef.current;
    const container = conRef.current;
    if (!button) return;

    const containerRect = container!.getBoundingClientRect();

    const btnWidth = button.getBoundingClientRect()?.width || 80;
    const btnHeight = 30;

    let x = left + 20;
    let y = top - 20;

    // 右边不够
    if (left + btnWidth + 40 > containerRect.width) {
      x = left - btnWidth - 20;
    }

    // 下边不够
    if (top + btnHeight + 40 > containerRect.height) {
      y = top - btnHeight - 20;
    }

    // 上边不够
    if (top - btnHeight - 20 < 0) {
      y = top + 20;
    }

    button.style.display = 'flex';
    button.style.left = `${x}px`;
    button.style.top = `${y}px`;
    showRipple(left, top);
    setClickLnglat(lnglat);
  };

  const showRipple = (x: ApiPayload, y: ApiPayload) => {
    const el = rippleRef.current;
    if (!el) return;

    el.style.left = `${x}px`;
    el.style.top = `${y}px`;

    // 重新触发动画
    el.classList.remove('active');
    void el.offsetWidth;
    el.classList.add('active');
  };

  const openAddRecord = (address: string|null) => {
    addRecord({
      worksheetId: worksheetInfo.worksheetId,
      defaultFormData:
        clickLnglat && view.viewControl
          ? {
              [view.viewControl]: JSON.stringify({
                x: clickLnglat.lng,
                y: clickLnglat.lat,
                address,
              }),
            }
          : {},
      onAdd: (record: ApiPayload) => {
        if (record) {
          handleRefresh();
          setClickLnglat(null);
        }
      },
    });
  };

  const addNewRecord = () => {
    resetAddRecordBtn();

    if (isGoogle) {
      gMapRef.current?.getAddress(clickLnglat!.lng, clickLnglat!.lat, address => {
        openAddRecord(address);
      });
      return;
    }

    aMapRef.current?.getAddress(clickLnglat!.lng, clickLnglat!.lat, (address: ApiPayload) => {
      openAddRecord(address);
    });
  };

  const renderContent = () => {
    const { viewControl } = view;
    const isHaveSelectControl =
      viewControl &&
      _.find(setSysWorkflowTimeControlFormat(controls, sheetSwitchPermit), item => item.controlId === viewControl);

    if (
      !isHaveSelectControl ||
      (isHaveSelectControl.type !== 40 &&
        (isHaveSelectControl.type !== 30 || isHaveSelectControl.sourceControlType !== 40))
    ) {
      return (
        <SelectField
          sheetSwitchPermit={sheetSwitchPermit}
          isCharge={isCharge}
          viewType={8}
          fields={filterAndFormatterControls({
            controls: controls,
            filter: l => l.type === 40 || (l.type === 30 && l.sourceControlType === 40),
            formatter: ({ controlName, controlId, type }) => ({
              text: controlName,
              value: controlId,
              icon: `icon-${getIconByType(type)}`,
            }),
          })}
          handleSelect={handleSelectField}
          toCustomWidget={() => {
            toEditWidgetPage(
              {
                sourceId: worksheetInfo.worksheetId,
                fromURL: `/app/${appId}/${groupId}/${worksheetInfo.worksheetId}/${viewId}`,
              },
              false,
            );
          }}
        />
      );
    }

    const markOptions = {
      ..._.pick(props, [
        'view',
        'isCharge',
        'appId',
        'worksheetInfo',
        'sheetSwitchPermit',
        'viewId',
        'groupId',
        'updateNavGroup',
        'sheetButtons',
        'printList',
      ]),
      mapViewState: mapViewState,
      controls: controls,
      mapViewConfig: mapViewConfig,
      isMobile: isMobile,
      mobileCloseCard: mobileCloseCard,
      onChangeRecordId: (value: ApiPayload) => {
        setRecordInfoRowId(value);
      },
      getData: () => initMapViewData(view),
      buttonsCheckStatus: buttonsCheckStatus,
    };

    const eventProps = {
      onZoomChange: handleZoomChange,
      setCenter,
      setOriginalCenter,
      ...(isMobile ? {} : { getLatLngOnClick, resetAddRecordBtn }),
    };

    return (
      <Con
        key={view.viewId}
        onTouchStartCapture={() => {
          if (!isMobile) return;
          $('.mapViewCard.active')[0] && setMobileCloseCard(!mobileCloseCard);
        }}
      >
        {isGoogle ? (
          <GMap
            ref={gMapRef}
            zoom={zoom}
            center={center}
            markers={markers}
            isCurrentPosition={isCurrentPosition}
            markOptions={markOptions}
            {...eventProps}
          />
        ) : (
          <Map
            ref={aMapRef}
            zoom={zoom}
            center={center}
            isCurrentPosition={isCurrentPosition}
            mapControl={mapControl}
            {...eventProps}
          >
            {markers &&
              markers.map(marker => {
                return (
                  <PinMarker
                    {...markOptions}
                    key={`PinMark-${marker.record["rowid"]}`}
                    isCurrent={_.get(mapViewState, 'searchData.rowid') === marker.record["rowid"]}
                    marker={marker}
                    handleRefresh={handleRefresh}
                  />
                );
              })}
          </Map>
        )}
      </Con>
    );
  };

  return (
    <div className="mapViewWrap" ref={conRef} style={{ height: '100%' }}>
      {refreshMap ? <LoadDiv /> : renderContent()}
      {recordInfoRowId && isMobile && (
        <RecordInfoModal
          className="full"
          visible={!!recordInfoRowId}
          appId={appId}
          worksheetId={worksheetInfo.worksheetId}
          enablePayment={worksheetInfo.enablePayment}
          worksheetInfo={worksheetInfo}
          viewId={viewId}
          rowId={recordInfoRowId}
          onClose={() => setRecordInfoRowId(null)}
          refreshCollectRecordList={() => init()}
          updateRow={() => init()}
          deleteRow={() => init()}
        />
      )}
      {!isMobile && (
        <Fragment>
          <ToolBar setMapCenter={setMapCenter} handleZoom={handleZoom} />
          <NewRecordBtn
            ref={newRecordBtnRef}
            className="addMapRecord"
            appPkg={appPkg}
            clickLnglat={clickLnglat}
            onClick={addNewRecord}
          >
            {/* 同 SheetHeader：底色是应用主题色，文字色要交给 --color-on-primary 算，
                不能写死白。.textWhite 带 !important，必须摘掉才轮得到它。 */}
            <Icon icon="plus" className="Font13 mRight5" style={{ color: 'var(--color-on-primary)' }} />
            <span className="bold" style={{ color: 'var(--color-on-primary)' }}>
              {advancedSetting.btnname || entityName || _l('记录')}
            </span>
          </NewRecordBtn>
          <Ripple ref={rippleRef} />
        </Fragment>
      )}
    </div>
  );
}

const ConnectedMapView = connect(
  (state: RootState) => ({
    ..._.pick(state.sheet, [
      'mapView',
      'worksheetInfo',
      'filters',
      'controls',
      'sheetSwitchPermit',
      'sheetButtons',
      'printList',
    ]),
  }),
  dispatch =>
    bindActionCreators({ ...viewActions, ...baseAction, ...navFilterActions, updateWorksheetControls }, dispatch),
)(MapView);

export default function MapViewCon(props: ApiPayload) {
  return (
    <DndProvider context={window} backend={HTML5Backend}>
      <ConnectedMapView {...props} />
    </DndProvider>
  );
}
