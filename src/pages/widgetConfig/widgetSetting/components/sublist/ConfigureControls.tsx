import { Fragment, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useSetState } from 'react-use';
import { Dropdown } from 'antd';
import cx from 'classnames';
import update from 'immutability-helper';
import _ from 'lodash';
import styled from 'styled-components';
import { v4 as uuidv4 } from 'uuid';
import { Dialog, Icon, Menu, MenuItem, SortableList, Support } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import worksheetAjax from 'src/api/worksheet';
import { DEFAULT_CONFIG, DEFAULT_DATA, WIDGET_GROUP_TYPE } from '../../../config/widget';
import { checkWidgetMaxNumErr, enumWidgetType, getWidgetInfo } from '../../../util';
import { dealCopyWidgetId } from '../../../util/data';
import { handleAdvancedSettingChange } from '../../../util/setting';
import { addCustomDialog } from '../CustomWidget/AddCustomDialog';
import SelectDataSource from '../SelectDataSource';
import SelectSheetFromApp from '../SelectSheetFromApp';
import SubControlConfig from './SubControlConfig';

const AllWidgetsWrap = styled.div`
  overflow: auto;
  background-color: var(--color-background-primary);
  max-height: 400px;
  box-shadow: var(--shadow-lg);

  .searchWrap {
    display: flex;
    align-items: center;
    width: 100%;
    padding: 0 var(--space-4);
    border-bottom: 1px solid var(--color-border-primary);
    input {
      line-height: 36px;
      border: none;
      outline: none;
      padding-left: var(--space-2);
    }
    + div {
      border: none !important;
    }
  }
  .ming.Item.widgetMenuItem {
    height: 36px;
    line-height: 36px;
  }
  .ming.Menu {
    width: 100%;
  }
  ul {
    max-height: 400px;
    overflow: auto;
  }
  .title {
    font-size: var(--font-sm);
    font-weight: bold;
    border-top: 1px solid var(--color-border-primary);
    line-height: 30px;
    padding-left: var(--space-4);
    padding-top: 6px;
    color: var(--color-text-tertiary);
  }
  .emptyText {
    margin: var(--space-5) 0 var(--space-8) 0;
    color: var(--color-text-tertiary);
    font-size: var(--font-sm);
    text-align: center;
    line-height: unset;
  }
`;

const WidgetInfo = styled.div`
  border: 1px solid var(--color-border-primary);
  border-radius: var(--radius-sm);
  background-color: var(--color-background-primary);
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 6px;
  .del {
    color: var(--color-text-tertiary);
    &:hover {
      color: var(--color-error-text);
    }
  }
  .widgetItem {
    display: flex;
    align-items: center;
    flex: 1;
    margin-right: var(--space-4);
    line-height: 36px;
    &:hover {
      border-color: var(--color-primary);
    }

    .name {
      flex: 1;
      padding-left: var(--space-3);
    }
  }
  .iconOption {
    width: 28px;
    display: flex;
    align-items: center;
    justify-content: center;
    line-height: 36px;
  }
`;
const ControlsWrap = styled.div`
  margin-top: var(--space-2);
  display: flex;
  line-height: 36px;
  color: var(--color-primary);
  position: relative;
  &:hover {
    color: var(--color-link-hover);
  }
  align-items: center;
  padding-left: var(--space-3);
  cursor: pointer;
  span {
    margin-left: 6px;
  }
  &.isBg {
    background-color: var(--color-background-secondary);
  }
  &.disabled {
    color: var(--color-text-disabled) !important;
    cursor: not-allowed;
  }
`;

const ConfigureWrap = styled.div`
  max-height: 440px;
  overflow-x: hidden;
  margin-right: -8px;
  padding-right: var(--space-2);
`;

const getFilterData = (value: string): Record<string, { widgets?: Record<string, { widgetName?: string }>; title: string }> => {
  if (!value) return WIDGET_GROUP_TYPE;
  let filterData: Record<string, { widgets: Record<string, { widgetName?: string }>; title: string }> = {};

  _.keys(WIDGET_GROUP_TYPE).forEach(key => {
    let filterWidgets: Record<string, { widgetName?: string }> = {};
    const { widgets = {}, title } = WIDGET_GROUP_TYPE[key as keyof typeof WIDGET_GROUP_TYPE];
    _.map(widgets, (widget: { widgetName?: string } = {}, itemKey) => {
      const type = enumWidgetType[itemKey];

      if (widget.widgetName!.includes(value) && !_.includes([22, 34, 43, 45, 49, 51, 52], type)) {
        filterWidgets[itemKey] = widget;
      }
    });
    if (!_.isEmpty(filterWidgets)) {
      filterData[key] = { title, widgets: filterWidgets };
    }
  });

  return filterData;
};

const SortableItem = ({ item, deleteWidget, copyWidget, configureWidget, DragHandle }: { item: ApiPayload; deleteWidget: ApiPayload; copyWidget: ApiPayload; configureWidget: ApiPayload; DragHandle: ApiPayload }) => {
  const { controlName, widgetName, type } = item;
  const { icon } = getWidgetInfo(type);
  return (
    <WidgetInfo>
      <DragHandle>
        <div className="iconOption grab">
          <Icon icon="drag" className="textTertiary hoverColorPrimary" />
        </div>
      </DragHandle>
      <div className="widgetItem noSelect overflow_ellipsis pointer" onMouseDown={configureWidget}>
        <Icon icon={icon} className="textTertiary Font_16" />
        <div className="name overflow_ellipsis" title={controlName || widgetName}>
          {controlName || widgetName}
        </div>
      </div>
      <div className="iconOption">
        <Tooltip title={_l('复制')}>
          <Icon icon="copy" className="copy pointer textTertiary hoverColorPrimary Font16" onMouseDown={copyWidget} />
        </Tooltip>
      </div>
      <div className="iconOption mRight5">
        <Tooltip title={_l('删除')}>
          <Icon icon="delete_12" className="del pointer Font16" onMouseDown={deleteWidget} />
        </Tooltip>
      </div>
    </WidgetInfo>
  );
};

export default function ConfigureControl(props: ApiPayload) {
  const { data, globalSheetInfo, controls, onChange, ...rest } = props;
  const { appId } = globalSheetInfo;
  const $ref = useRef<HTMLDivElement>(null);
  const $wrap = useRef<HTMLDivElement>(null);
  const [activeWidgetIndex, setWidgetIndex] = useState(-1);
  const [visible, setValue] = useState(false);
  const [searchValue, setSearchValue] = useState('');
  const [{ selectCascadeDataSourceVisible }, setVisible] = useSetState({ selectCascadeDataSourceVisible: false });
  let dataSource = '';
  let controlName = '';
  const disabledAdd = _.get(controls, 'length') >= 100;
  const count = controls.length;
  const filterData = getFilterData(searchValue);

  useEffect(() => {
    setWidgetIndex(-1);
  }, [data.controlId]);

  // 子表字段增删改序后，controlssorts 必须跟着 showControls 一起更新，否则渲染时列顺序会错乱
  const updateControlsWithSorts = (nextControls: ApiPayload) => ({
    ...handleAdvancedSettingChange(data, {
      controlssorts: JSON.stringify(
        nextControls.map(({ controlId }: { controlId?: string; [key: string]: any }) => controlId),
      ),
    }),
    relationControls: nextControls,
    showControls: nextControls.map(({ controlId }: { controlId?: string; [key: string]: any }) => controlId),
  });

  const addControl = (control: ApiPayload) => {
    const nextControls = controls.concat(control);
    onChange(updateControlsWithSorts(nextControls));
    // 滚动条拖底
    if (count >= 10 && $wrap && $wrap.current) {
      const wrapTimer = setTimeout(() => {
        $wrap.current!.scrollTop = (count + 1) * 44 - 440;
        clearTimeout(wrapTimer);
      }, 50);
    }
  };

  const SelectWidgetMenu = (
    <AllWidgetsWrap>
      <Menu>
        <div className="searchWrap" onClick={e => e.stopPropagation()}>
          <Icon icon="search" className="Font16 textSecondary" />
          <input
            name="sublistConfigureControls"
            autoComplete="off"
            autoFocus
            className="flex"
            value={searchValue}
            placeholder={_l('搜索')}
            onChange={e => {
              setSearchValue(e.target.value);
            }}
          />
          {searchValue && <Icon icon="cancel" className="textTertiary pointer Font15" onClick={() => setSearchValue('')} />}
        </div>
        {_.isEmpty(filterData) ? (
          <div className="emptyText">{_l('没有搜索结果')}</div>
        ) : (
          <Fragment>
            {_.keys(filterData).map(groupType => {
              const { title, widgets } = filterData[groupType]!;
              // if (groupType === 'SPECIAL') return null;
              return (
                <Fragment key={groupType}>
                  <div className="title">{title}</div>
                  {_.keys(widgets).map(key => {
                    const type = enumWidgetType[key];
                    const { icon, widgetName } = DEFAULT_CONFIG[key as keyof typeof DEFAULT_CONFIG];
                    const defaultData: { controlName?: string | undefined; [field: string]: unknown } =
                      DEFAULT_DATA[key as keyof typeof DEFAULT_DATA] || {};
                    const data = {
                      ...defaultData,
                      controlName: type === 10010 ? _l('备注') : defaultData.controlName,
                      type,
                      controlId: uuidv4(),
                    };
                    if ((md.global.SysSettings.hideWorksheetControl || '').includes(key)) return null;
                    // 子表表单不允许再添加分段、子表、文本识别、嵌入、查询记录、备注
                    if (_.includes([22, 34, 43, 45, 49, 51, 52], type)) return null;
                    return (
                      <MenuItem
                        key={type}
                        className="widgetMenuItem"
                        icon={
                          <Icon icon={icon} style={{ verticalAlign: 'text-top' }} className="pointer Font16" />
                        }
                        onClick={() => {
                          if (disabledAdd) {
                            alert(_l('最多添加100个字段'), 3);
                            return;
                          }

                          const err = checkWidgetMaxNumErr(data, controls);

                          if (err) {
                            alert(err, 3);
                            return;
                          }

                          if (type === 35) {
                            setValue(false);
                            setVisible({ selectCascadeDataSourceVisible: true });
                            return;
                          }

                          if (type === 29) {
                            setValue(false);
                            Dialog.confirm({
                              title: _l('选择工作表'),
                              children: (
                                <Fragment>
                                  <div className="intro" style={{ color: 'var(--color-text-tertiary)' }}>
                                    {_l('在表单中显示关联的记录。如：订单关联客户')}
                                    <Support
                                      type={3}
                                      text={_l('帮助')}
                                      href={'https://help.mingdao.com/worksheet/control-relationship'}
                                    />
                                  </div>
                                  <SelectSheetFromApp
                                    globalSheetInfo={globalSheetInfo}
                                    onChange={({ sheetId, sheetName }: { sheetId: string; sheetName: string }) => {
                                      dataSource = sheetId;
                                      controlName = sheetName;
                                    }}
                                  />
                                </Fragment>
                              ),
                              okText: _l('确定'),
                              onOk: () => {
                                if (dataSource) {
                                  worksheetAjax
                                    .getWorksheetInfo({
                                      worksheetId: dataSource,
                                      getTemplate: true,
                                    })
                                    .then(res => {
                                      addControl({
                                        ...data,
                                        controlName,
                                        dataSource,
                                        relationControls: (res.template || {}).controls || [],
                                      });
                                    });
                                  return;
                                }

                                alert(_l('没有选择工作表'), 3);
                              },
                            });
                            return;
                          }

                          if (type === 54) {
                            setValue(false);
                            addCustomDialog({
                              ...props,
                              data,
                              onOk: (nextData: ApiPayload) => {
                                addControl(nextData);
                              },
                              onCancel: () => {
                                handleDeleteWidget(controls.length);
                              },
                            });
                            return;
                          } else {
                            addControl(data);
                          }
                        }}
                      >
                        <span style={{ marginLeft: '8px' }}>{widgetName}</span>
                      </MenuItem>
                    );
                  })}
                </Fragment>
              );
            })}
          </Fragment>
        )}
      </Menu>
    </AllWidgetsWrap>
  );

  const handleDeleteWidget = (index: number) => {
    const newRelationControls = update(controls, { $splice: [[index, 1]] });
    onChange(updateControlsWithSorts(newRelationControls));
  };

  const handleCopyWidget = (index: number) => {
    const curControl = controls[index];
    const newRelationControls = controls.concat([dealCopyWidgetId(curControl)]);
    onChange(updateControlsWithSorts(newRelationControls));
  };

  const handleControlDataChange = (_id: unknown, obj: ApiPayload) => {
    onChange({
      relationControls: update(controls, {
        [activeWidgetIndex]: { $apply: (item: ApiPayload) => ({ ...item, ...obj }) },
      }),
    });
    window.clearLocalDataTime({
      requestData: { worksheetId: data.dataSource },
      clearSpecificKeys: ['Worksheet_GetWorksheetInfo', 'Worksheet_GetWorksheetBaseInfo'],
    });
  };

  return (
    <Fragment>
      {selectCascadeDataSourceVisible && (
        <SelectDataSource
          editType={0}
          appId={appId}
          onClose={() => {
            setVisible({ selectCascadeDataSourceVisible: false });
          }}
          globalSheetInfo={globalSheetInfo}
          onOk={({ sheetId, viewId }: { viewId?: string; [key: string]: any }) => {
            const defaultData = DEFAULT_DATA.CASCADER;
            setVisible({ selectCascadeDataSourceVisible: false });
            if (!sheetId) {
              alert(_l('没有选择工作表'), 3);
              return;
            }

            if (!viewId) {
              alert(_l('没有选择视图'), 3);
              return;
            }

            addControl({
              ...defaultData,
              type: 35,
              controlId: uuidv4(),
              dataSource: sheetId,
              viewId,
            });
          }}
        />
      )}
      {count > 0 && (
        <ConfigureWrap ref={$wrap}>
          <SortableList
            useDragHandle
            items={controls}
            itemKey="controlId"
            onSortEnd={nextControls => {
              onChange(updateControlsWithSorts(nextControls));
            }}
            renderItem={({ item, index, DragHandle }: { index?: number; [key: string]: any }) => (
              <SortableItem
                item={item}
                DragHandle={DragHandle}
                copyWidget={() => handleCopyWidget(index!)}
                deleteWidget={() => handleDeleteWidget(index!)}
                configureWidget={() => setWidgetIndex(index!)}
              />
            )}
          />
        </ConfigureWrap>
      )}
      <Dropdown
        trigger={['click']}
        open={visible}
        popupRender={() => SelectWidgetMenu}
        onOpenChange={value => {
          setValue(value);
          if (!value) {
            setSearchValue('');
          }
        }}
        getPopupContainer={() => $ref.current!}
      >
        <ControlsWrap className={cx({ disabled: disabledAdd, isBg: !count })} ref={$ref}>
          <Icon icon="plus" className="Font16" />
          <span>{_l('添加字段')}</span>
        </ControlsWrap>
      </Dropdown>
      {activeWidgetIndex > -1 &&
        createPortal(
          <SubControlConfig
            controls={controls}
            control={controls[activeWidgetIndex]}
            subListData={data}
            backTop={() => {
              setWidgetIndex(-1);
            }}
            changeWidgetData={handleControlDataChange}
            globalSheetInfo={globalSheetInfo}
            {...rest}
          />,
          document.getElementById('widgetConfigSettingWrap')!,
        )}
    </Fragment>
  );
}
