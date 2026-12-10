import { Fragment, useRef, useState } from 'react';
import { Dropdown } from 'antd';
import cx from 'classnames';
import update from 'immutability-helper';
import { isEmpty } from 'lodash';
import styled from 'styled-components';
import { Dialog, Icon } from 'ming-ui';
import type { FormControl } from 'src/utils/controlTypes';
import { COMMON, TEMPLATE_TYPE } from '../../config/ocr';
import { DropdownPlaceholder, SelectFieldsWrap } from '../../styled';
import { getAdvanceSetting, getIconByType } from '../../util';
import { handleAdvancedSettingChange } from '../../util/setting';

const ConfigRelation = styled.div`
  .title {
    margin: var(--space-6) 0 var(--space-3) 0;
  }

  .mapItem {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-top: 10px;
    .ant-dropdown-trigger {
      margin: 0;
    }
    .mapIcon {
      color: var(--color-primary);
    }
    .Dropdown,
    .ming.Menu {
      width: 100%;
    }
    .item,
    .field {
      width: 45%;
    }
    .item {
      background-color: var(--color-background-secondary);
      line-height: 36px;
      padding: 0 var(--space-3);
      border-radius: var(--radius-sm);
    }
    .infoWrap {
      display: flex;
      align-items: center;
      flex: 1;
      .name {
        display: flex;
        align-items: center;
        flex: 1;
        i {
          margin-right: 6px;
        }
      }
    }
  }
`;

const MAP_FIELDS_DROPDOWN_HEIGHT = 260;

// 获取映射类型
const getMapByType = (type: ApiPayload) => {
  const { map } = TEMPLATE_TYPE.find(item => item.value === type)!;
  return map || COMMON;
};

function MapItem(props: ApiPayload) {
  const {
    allControls,
    ocrMap,
    value,
    text,
    match,
    withSubList,
    setMap,
  }: { allControls: FormControl[]; [key: string]: any } = props;
  const placeholderRef = useRef<HTMLDivElement>(null);
  const [isHover, setHover] = useState(false);
  const [placement, setPlacement] = useState<'bottomLeft' | 'topLeft'>('bottomLeft');
  const getSubList = () => allControls.filter(item => item.type === 34);

  const updatePlacement = () => {
    const rect = placeholderRef.current && placeholderRef.current.getBoundingClientRect();

    if (!rect) return;

    const bottomSpace = window.innerHeight - rect.bottom;
    const shouldShowOnTop = bottomSpace < MAP_FIELDS_DROPDOWN_HEIGHT && rect.top > bottomSpace;
    setPlacement(shouldShowOnTop ? 'topLeft' : 'bottomLeft');
  };

  // 获取所有可选的映射字段
  const getSelectableControls = (match: ApiPayload, withSubList = false) => {
    const allCid = ocrMap.map((item: { cid: ApiPayload }) => item.cid);
    const allSubCid = ocrMap.map((item: { subCid: ApiPayload }) => item.subCid);
    const filterControls = (controls: FormControl[] = [], exclude: (string | undefined)[] = []) =>
      controls.filter(item => match.includes(item.type) && !exclude.includes(item.controlId));
    let controls: { id: string; name?: string | undefined; controls: FormControl[] }[] = [
      {
        id: 'current',
        controls: filterControls(allControls, allCid),
      },
    ];
    if (!withSubList) return controls;
    const subList = getSubList();
    subList.forEach(({ controlId, relationControls = [], controlName }) => {
      if (relationControls.length > 0) {
        controls.push({
          id: controlId!,
          name: controlName,
          controls: filterControls(relationControls, allSubCid),
        });
      }
    });
    return controls;
  };

  const getControlInfo = (value: ApiPayload) => {
    const { cid, subCid } = ocrMap.find((item: { type: ApiPayload }) => parseFloat(item.type) === value) || {};
    let control = allControls.find(item => item.controlId === cid) || {};

    if (subCid) {
      control = (control.relationControls || []).find(item => item.controlId === subCid) || {};
      return control;
    }

    return control;
  };

  const selectableControls = getSelectableControls(match, withSubList);
  const isHaveSelectableControls = selectableControls.some(item => item.controls.length > 0);
  const info = getControlInfo(value);

  const renderControlItem = ({ id, name, controls }: { id: string; name?: string | undefined; controls: FormControl[] }) => {
    if (!isHaveSelectableControls) {
      return id === 'current' ? <div className="emptyText textTertiary">{_l('无可选控件')}</div> : null;
    }

    return controls.length > 0 ? (
      <ul key={id} className="relateSheetList">
        <li>
          {name && (
            <div className="title textSecondary">
              <span>{name}</span>
            </div>
          )}
          <ul className="fieldList">
            {controls.map(({ type, controlId, controlName }: FormControl) => {
              let para: { type: number; name: string; cid?: string | undefined; subCid?: string | undefined } = {
                type: value,
                name: text,
                cid: controlId!,
              };

              if (id && id !== 'current') {
                para = { ...para, cid: id, subCid: controlId };
              }

              return (
                <li
                  key={controlId}
                  className="overflow_ellipsis"
                  onClick={() => {
                    const index = ocrMap.findIndex((item: ApiPayload) => item.type === value);

                    if (index > -1) {
                      setMap(update(ocrMap, { $splice: [[index, 1, para]] }));
                    } else {
                      setMap(ocrMap.concat(para));
                    }
                  }}
                >
                  <Icon icon={getIconByType(type)} />
                  {controlName}
                </li>
              );
            })}
          </ul>
        </li>
      </ul>
    ) : null;
  };

  return (
    <div className="mapItem">
      <div className="item">{text}</div>
      <Icon icon="arrow_forward" className="mapIcon Font20" />
      <div className="field">
        <Dropdown
          trigger={['click']}
          placement={placement}
          popupRender={() => (
            <SelectFieldsWrap className="mapFieldsWrap">
              <div className="fieldsWrap">{selectableControls.map(renderControlItem)}</div>
            </SelectFieldsWrap>
          )}
        >
          <DropdownPlaceholder
            ref={placeholderRef}
            onClick={updatePlacement}
            onMouseEnter={() => setHover(true)}
            onMouseLeave={() => setHover(false)}
          >
            {isEmpty(info) ? (
              <div className="infoWrap">
                <div className="name textTertiary">{_l('请选择')}</div>
                <Icon icon="arrow-down-border" className="Font14 textTertiary" />
              </div>
            ) : (
              <div className="infoWrap">
                <div className="name">
                  <Icon icon={getIconByType(info.type)} className="textTertiary Font14" />
                  {info.controlName}
                </div>
                <Icon
                  icon={isHover ? 'cancel' : 'arrow-down-border'}
                  className={cx('Font14', isHover ? 'textSecondary' : 'textTertiary')}
                  onClick={e => {
                    e.stopPropagation();
                    const index = ocrMap.findIndex((item: ApiPayload) => item.type === value);

                    if (index > -1) {
                      setMap(update(ocrMap, { $splice: [[index, 1]] }));
                    }
                  }}
                />
              </div>
            )}
          </DropdownPlaceholder>
        </Dropdown>
      </div>
    </div>
  );
}

export default function OcrMap({ data, onChange, onClose, ...rest }: { data: FormControl; onChange: (data: FormControl) => void; onClose(): void; allControls: FormControl[] }) {
  const { enumDefault = 0 } = data;

  const [ocrMap, setMap] = useState(getAdvanceSetting(data, 'ocrmap') || []);

  const renderItem = ({ items, title, withSubList }: { title?: string; [key: string]: any }) => {
    // 批量：增值税不支持发票明细映射
    if (enumDefault === 3 && getAdvanceSetting(data, 'ocrmaptype') === 2 && withSubList) return null;
    return (
      <Fragment>
        {title && <div className="title textSecondary">{title}</div>}
        {items.map((item: ApiPayload, index: number) => {
          return <MapItem key={index} {...rest} {...item} withSubList={withSubList} ocrMap={ocrMap} setMap={setMap} />;
        })}
      </Fragment>
    );
  };

  const renderMapDetail = () => {
    const mapDetail = getMapByType(enumDefault);
    return mapDetail.map(renderItem);
  };

  return (
    <Dialog
      width={640}
      visible
      title={_l('建立字段映射')}
      onOk={() => {
        onChange(handleAdvancedSettingChange(data, { ocrmap: JSON.stringify(ocrMap) }));
        onClose();
      }}
      onCancel={() => onClose()}
    >
      <ConfigRelation>{renderMapDetail()}</ConfigRelation>
    </Dialog>
  );
}
