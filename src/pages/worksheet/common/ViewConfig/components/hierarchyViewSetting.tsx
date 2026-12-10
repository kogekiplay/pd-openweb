import { useSetState } from 'react-use';
import { Menu } from 'antd';
import Trigger from '@rc-component/trigger';
import cx from 'classnames';
import update from 'immutability-helper';
import _ from 'lodash';
import styled from 'styled-components';
import { Icon, LoadDiv } from 'ming-ui';
import worksheetAjax from 'src/api/worksheet';
import VerifyDel from 'src/pages/worksheet/views/components/VerifyDel';
import { filterAndFormatterControls } from 'src/pages/worksheet/views/util';
import type { FormControl } from 'src/utils/controlTypes';
import Abstract from './Abstract';
import CardDisplay from './CardDisplay';
import CoverSetting from './CoverSettingCon';
import DisplayControl from './DisplayControl';
import TitleControl from './TitleControl';

const EmptyHint = styled.div`
  margin: -6px 0 0 var(--space-5);
  padding: 18px var(--space-3);
  border-radius: var(--radius-sm);
  width: 280px;
  color: var(--color-text-tertiary);
  font-size: var(--font-sm);
`;

const Wrap = styled.div`
  width: 440px;
  .ant-menu-item {
    clear: both;
    color: var(--color-text-primary);
    cursor: pointer;
    font-size: var(--font-md);
    font-weight: 400;
    line-height: 36px !important;
    height: 36px !important;
    margin: 0;
    transition: all 0.3s;
    margin: 0 !important;
  }
  .ant-menu-item:hover {
    background-color: var(--color-background-hover);
    color: var(--color-text-primary) !important;
  }
`;

const HierarchyViewSettingWrap = styled.div(
  ({ hsList }) => `
  margin-top: ${!hsList ? 0 : -20}px;
  margin-bottom: var(--space-3);

  li {
    &:last-child {
      border: none;
    }
    &.currentSheet {
      .config.visible {
        max-height: 1600px;
      }
    }
    .display {
      display: flex;
      justify-content: space-between;
      align-items: center;
      line-height: 48px;
      width: 100%;
      padding: var(--space-1) 0;
      border-bottom: 1px solid var(--color-border-secondary);
      &.borderBottomNone {
        border-bottom: 1px solid transparent;
      }
      &:hover {
        .delete {
          visibility: visible;
        }
      }
      .delete {
        visibility: hidden;
      }
      .handle {
        display: flex;
        align-items: center;
        .switchVisible {
          cursor: pointer;
          padding-left: var(--space-5);
          color: var(--color-text-secondary);
          &:hover {
            color: var(--color-primary-text);
          }
        }
        .delete {
          color: var(--color-text-secondary);
          &:hover {
            color: var(--color-error-text);
          }
        }
      }
    }
    .info {
      display: flex;
      align-items: center;
      i,
      .icon {
        cursor: pointer;
        font-size: var(--font-lg);
      }
      .controlName {
        margin: 0 var(--space-2);
        max-width: 140px;
      }
      .sheetInfo {
        max-width: 140px;
      }
    }
    .config {
      transition: max-height 0.25s;
      max-height: 0;
      display: none;
      .content {
        opacity: 0;
        visibility: hidden;
        transition: all 0.25s;
      }
      &.visible {
        max-height: 3000px;
        display: block;
        margin-top: -4px;
        padding-bottom: var(--space-1);
        border-bottom: 1px solid var(--color-border-secondary);
        .content {
          padding-top: 10px;
          padding-bottom: var(--space-6);
          opacity: 1;
          visibility: visible;
        }
      }
    }
  }
  .grade {
    margin-right: 30px;
  }
  .controlName {
    margin: 0 var(--space-1) 0 var(--space-3);
    color: var(--color-text-title);
  }
  .relateItem {
    display: flex;
    align-items: center;
    line-height: 36px;
    margin-top: 10px;
  }
  li {
    .gradeName {
      width: 56px;
    }
    .controlInfo {
      width: 260px;
      position: relative;
      background-color: var(--color-background-secondary);
      margin-left: 10px;
      border-radius: var(--radius-sm);
    }

    .deleteWrap {
      position: absolute;
      top: 0;
      right: -24px;
    }
  }
  .addRelate {
    color: var(--color-primary-text);
    font-weight: bold;
    cursor: pointer;
    margin-top: 18px;
    &:hover {
      color: var(--color-link-hover);
    }
  }
`,
);

const isVisible = (control: FormControl) => {
  let { fieldPermission = '111' } = control;
  const [visible] = fieldPermission.split('');

  if (visible === '0') {
    return false;
  }

  return true;
};

export default function HierarchyViewSetting(props: ApiPayload) {
  const { view, currentSheetInfo, updateCurrentView, appId, filteredColumns, forCarSet } = props;
  const { viewControls = [], advancedSetting, layersName } = view as {
    viewControls?: {
      worksheetId?: string | undefined; controlId?: string | undefined; showControls?: (string | undefined)[] | undefined;
      worksheetName?: string | undefined; controlName?: string | undefined; showControlName?: boolean; coverCid?: string | undefined;
      coverType?: number; advancedSetting?: Record<string, string>;
    }[];
    advancedSetting?: Record<string, string>;
    layersName?: string[];
  };

  const [{ activeIndex, delIndex, popupVisible }, setSetting] = useSetState({
    activeIndex: -1,
    delIndex: -1,
    popupVisible: false,
  });

  const getSelectableControls = (sheetInfo: HapApi.MD.Web.Ajax.ResultModel.Worksheet.WorksheetModel) => {
    const { controls = [] }: { controls?: FormControl[] | undefined } = _.get(sheetInfo, 'template') || {};
    const existSheet = viewControls.map((item: { worksheetId?: ApiPayload }) => item.worksheetId);
    return _.filter(
      controls,
      item =>
        (item.type === 29 ||
          (item.type === 34 && _.includes(['0', '1'], _.get(item, 'advancedSetting.detailworksheettype')))) &&
        !_.includes(existSheet, item.dataSource),
    );
  };

  const [{ availableControls, controlLoading }, setControls] = useSetState({
    availableControls: getSelectableControls(currentSheetInfo),
    controlLoading: false,
  });

  const switchActive = (index: number) => {
    if (index === activeIndex) {
      setSetting({ activeIndex: -1 });
    } else {
      setSetting({ activeIndex: index });
    }
  };

  const handleChange = (obj: ApiPayload, isUpdate = true) => {
    updateCurrentView({ appId, ...view, ...obj }, isUpdate);
  };

  const getAvailableControls = () => {
    const { worksheetId = '' } = _.last(viewControls) || {};
    const prevViewControl = _.last(viewControls.slice(0, -1));
    if (controlLoading) return;
    setControls({ controlLoading: true });
    worksheetAjax
      .getWorksheetInfo({
        worksheetId,
        getTemplate: true,
        relationWorksheetId: prevViewControl ? prevViewControl.worksheetId : currentSheetInfo.worksheetId,
      })
      .then(data => {
        setControls({
          availableControls: getSelectableControls(data),
        });
      })
      .finally(() => {
        setControls({ controlLoading: false });
      });
  };

  const addViewControl = (item: FormControl) => {
    worksheetAjax.getWorksheetInfo({ worksheetId: item.dataSource, getTemplate: true }).then(data => {
      const controls: FormControl[] = data.template!.controls!;
      const coverControls = filterAndFormatterControls({
        controls: controls.filter((l: FormControl) => isVisible(l)).filter(c => !!c.controlName),
        ////扫码|附件可作为封面
        filter: item => [14, 47].includes(item.type!) || [14, 47].includes(item.sourceControlType!),
      });
      setControls({
        availableControls: getSelectableControls(data),
      });
      handleChange({
        viewControls: viewControls.concat({
          worksheetName: data.name,
          worksheetId: data.worksheetId,
          controlId: item.controlId,
          controlName: item.controlName,
          showControlName: true,
          coverCid: coverControls[0] ? coverControls[0].value : undefined,
          coverType: 0,
          advancedSetting: { coverposition: '0' },
          showControls: controls
            .filter((item: FormControl) => item.attribute !== 1)
            .slice(0, 2)
            .map(({ controlId }) => controlId),
        }),
        editAttrs: ['viewControls'],
      });
    });
  };

  const deleteViewControl = (index: number) => {
    if (index <= 1) {
      handleChange({
        viewControls: [
          {
            worksheetId: currentSheetInfo.worksheetId,
            worksheetName: currentSheetInfo.name,
          },
        ],
        layersName: [currentSheetInfo.name],
        editAttrs: ['viewControls', 'layersName'],
      });
      setControls({
        availableControls: getSelectableControls(currentSheetInfo),
      });
    } else {
      handleChange({
        viewControls: viewControls.slice(0, index),
        layersName: (layersName || '').slice(0, index),
        editAttrs: ['viewControls', 'layersName'],
      });
    }
  };

  const renderRelate = () => {
    if (controlLoading) return <LoadDiv />;
    return availableControls.length > 0 ? (
      <Menu style={{ maxHeight: 300, overflowY: 'auto' }}>
        {availableControls.map((item: FormControl) => {
          const { controlId, controlName } = item;
          return (
            <Menu.Item
              key={controlId}
              onClick={() => {
                addViewControl(item);
                setSetting({ popupVisible: false });
              }}
            >
              <Icon icon="link2" className="textTertiary Font15" />
              <span style={{ marginLeft: '6px' }} className="controlName Bold">
                {controlName}
              </span>
            </Menu.Item>
          );
        })}
      </Menu>
    ) : (
      <EmptyHint>{_l('没有可选择的关联字段')}</EmptyHint>
    );
  };

  return (
    <HierarchyViewSettingWrap hsList={viewControls.length > 0}>
      {viewControls.map((item: { worksheetId?: ApiPayload; controlName?: ApiPayload; worksheetName?: ApiPayload }, index: number) => {
        const visible = activeIndex === index;
        return item.worksheetId === currentSheetInfo.worksheetId ? (
          <li className="currentSheet">
            <div
              className={cx('display', { borderBottomNone: visible, Hand: forCarSet })}
              onClick={() => forCarSet && switchActive(index)}
            >
              <div className="info">
                <Icon icon="view" className="Font18 textTertiary" />
                <span className="controlName Font14 Bold overflow_ellipsis">{currentSheetInfo.name}</span>
                <span className="textTertiary pLeft3 pRight3">({_l('本表')})</span>
              </div>
              {forCarSet && (
                <div className="handle">
                  <div className="switchVisible">
                    <Icon
                      icon={activeIndex === index ? 'arrow-up-border' : 'arrow-down-border'}
                      className="textTertiary"
                    />
                  </div>
                </div>
              )}
            </div>
            <div className={cx('config', { visible })}>
              <div className="content">
                <TitleControl
                  {...props}
                  className="mBottom32"
                  advancedSetting={advancedSetting}
                  isCard
                  handleChange={value => {
                    updateCurrentView({
                      ...view,
                      appId,
                      advancedSetting: { viewtitle: value },
                      editAttrs: ['advancedSetting'],
                      editAdKeys: ['viewtitle'],
                    });
                  }}
                />
                {/* abstract：摘要控件ID */}
                <Abstract
                  {...props}
                  advancedSetting={advancedSetting}
                  handleChange={(value: ApiPayload) => {
                    updateCurrentView({
                      ...view,
                      appId,
                      advancedSetting: value,
                      editAttrs: ['advancedSetting'],
                      editAdKeys: _.keys(value),
                    });
                  }}
                />
                {/* 显示字段 */}
                <DisplayControl
                  {...props}
                  worksheetControls={filteredColumns}
                  handleChange={(data: ApiPayload) => {
                    updateCurrentView({ ...view, appId, ...data });
                  }}
                  handleChangeSort={({ newControlSorts, newShowControls }: { newControlSorts?: ApiPayload; newShowControls?: ApiPayload }) => {
                    updateCurrentView({
                      appId,
                      ...view,
                      controlsSorts: newControlSorts,
                      displayControls: newShowControls,
                      editAttrs: ['controlsSorts', 'displayControls'],
                    });
                  }}
                />
                {/* 封面图片 */}
                <CoverSetting
                  {...props}
                  advancedSetting={advancedSetting}
                  // 是否显示
                  handleChangeIsCover={(value: string) =>
                    updateCurrentView({
                      ...view,
                      appId,
                      coverCid: value === 'notDisplay' ? '' : value,
                      editAttrs: ['coverCid'],
                    })
                  }
                  handleChangeCoverWidth={(value: ApiPayload) => {
                    updateCurrentView({
                      ...view,
                      appId,
                      editAdKeys: ['cardwidth'],
                      advancedSetting: { cardwidth: value },
                      editAttrs: ['advancedSetting'],
                    });
                  }}
                  // 允许点击查看
                  handleChangeOpencover={(value: ApiPayload) => {
                    updateCurrentView({
                      ...view,
                      appId,
                      advancedSetting: { opencover: value },
                      editAttrs: ['advancedSetting'],
                      editAdKeys: ['opencover'],
                    });
                  }}
                  handleChangeCoverStyle={(value: ApiPayload) => {
                    updateCurrentView({
                      ...view,
                      appId,
                      advancedSetting: { coverstyle: value },
                      editAdKeys: ['coverstyle'],
                      editAttrs: ['advancedSetting'],
                    });
                  }}
                />
              </div>
            </div>
          </li>
        ) : (
          <li key={item.worksheetId}>
            <div
              className={cx('display', { borderBottomNone: visible, Hand: forCarSet })}
              onClick={() => forCarSet && switchActive(index)}
            >
              <div className="info">
                <Icon icon="link2" className="textTertiary Font18" />
                <div className="controlName overflow_ellipsis Font14 Bold">
                  {item.controlName || item.worksheetName}
                </div>
                <div className="sheetInfo textTertiary overflow_ellipsis">
                  {_l('( 工作表: %0 )', item.worksheetName)}
                </div>
              </div>
              <div className="handle">
                {!forCarSet && (
                  <VerifyDel
                    title={_l('删除本级和之后的所有层级')}
                    visible={index === delIndex}
                    onVisibleChange={visible => !visible && setSetting({ delIndex: -1 })}
                    popupAlign={{
                      offset: [-100, 0],
                    }}
                    onDel={e => {
                      e.stopPropagation();
                      deleteViewControl(index);
                      setSetting({ delIndex: -1 });
                    }}
                    onCancel={e => {
                      e.stopPropagation();
                      setSetting({ delIndex: -1 });
                    }}
                  >
                    <Icon
                      icon="delete_12"
                      className="delete pointer"
                      onClick={e => {
                        e.stopPropagation();
                        setSetting({ delIndex: index });
                      }}
                    />
                  </VerifyDel>
                )}
                {forCarSet && (
                  <div className="switchVisible">
                    <Icon icon={visible ? 'arrow-up-border' : 'arrow-down-border'} />
                  </div>
                )}
              </div>
            </div>
            <div className={cx('config', { visible })}>
              <div className="content">
                <CardDisplay
                  {...item}
                  updateViewShowcount={props.updateViewShowcount}
                  visible={visible}
                  handleDisplayChange={obj =>
                    handleChange({
                      viewControls: update(viewControls, {
                        [index]: { $apply: (item: ApiPayload) => ({ ...item, ...obj }) },
                      }),
                      editAttrs: ['viewControls'],
                    })
                  }
                />
              </div>
            </div>
          </li>
        );
      })}
      {!forCarSet && (
        <Trigger
          action={['click']}
          getPopupContainer={() => document.body}
          popupClassName="addHierarchyRelate"
          popupAlign={{
            points: ['tl', 'bl'],
            offset: [0, 4],
            overflow: { adjustX: true, adjustY: true },
          }}
          popupVisible={popupVisible}
          onPopupVisibleChange={popupVisible => setSetting({ popupVisible })}
          popup={<Wrap className="Relative ant-dropdown-menu">{renderRelate()}</Wrap>}
        >
          <div className={cx('addRelate')} onClick={getAvailableControls}>
            <Icon icon="add" className="Font20" />
            <span className="InlineBlock TxtTop">{_l('下一级关联')}</span>
          </div>
        </Trigger>
      )}
    </HierarchyViewSettingWrap>
  );
}
