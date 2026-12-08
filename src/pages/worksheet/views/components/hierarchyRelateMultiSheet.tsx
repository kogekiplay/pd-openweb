import { Fragment, useRef, useState } from 'react';
import { useSetState } from 'react-use';
import { Dropdown, Menu } from 'antd';
import _ from 'lodash';
import styled from 'styled-components';
import { Icon, LoadDiv } from 'ming-ui';
import worksheetAjax from 'src/api/worksheet';
import { filterAndFormatterControls } from 'src/pages/worksheet/views/util';
import type { FormControl } from 'src/utils/controlTypes';
import { replaceControlsTranslateInfo } from 'src/utils/translate';
import VerifyDel from './VerifyDel';

const optionalPlacement = (placement: string | undefined): Record<string, unknown> =>
  placement === undefined ? {} : { placement };

const ControlsWrap = styled.div`
  .grade {
    margin-right: 30px;
  }
  .controlName {
    margin: 0 var(--space-3);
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
      display: flex;
      align-items: center;
      width: 320px;
      padding-left: var(--space-3);
      position: relative;
      background-color: var(--color-background-secondary);
      border-radius: var(--radius-sm);
      .controlName {
        max-width: 90px;
      }
      .sheetName {
        max-width: 170px;
      }
    }

    .deleteWrap {
      position: absolute;
      top: 0;
      right: -24px;
      i {
        color: var(--color-text-tertiary);
        cursor: pointer;
        &:hover {
          color: var(--color-error);
        }
      }
    }
  }
  .addRelate {
    margin-top: 6px;
    width: 280px;
    color: var(--color-primary-text);
    font-weight: bold;
    line-height: 36px;
    cursor: pointer;
  }
`;
const EmptyHint = styled.div`
  padding: var(--space-3);
  background: var(--color-background-primary);
  border-radius: var(--radius-sm);
  box-shadow: var(--shadow-lg);
  width: 280px;
  color: var(--color-text-tertiary);
  font-size: var(--font-sm);
  font-weight: 500;
`;

const InputWrap = styled.div`
  display: flex;
  align-items: center;
  width: 100%;
  padding: 0 var(--space-3);
  border-bottom: 1px solid var(--color-border-secondary);
  input {
    line-height: 32px;
    border: none;
    outline: none;
    padding-left: var(--space-2);
  }
`;

const isVisible = (control: FormControl) => {
  let { fieldPermission = '111' } = control;
  const [visible] = fieldPermission.split('');

  if (visible === '0') {
    return false;
  }

  return true;
};

export default function HierarchyRelateMultiSheet({ worksheetInfo, viewControls, updateViewControls }: { worksheetInfo: any; viewControls: any; updateViewControls: any }) {
  const getSelectableControls = (sheetInfo: any) => {
    const { controls = [] }: { controls: FormControl[]; [key: string]: any } = _.get(sheetInfo, 'template') || {};
    const existSheet = viewControls.map((item: any) => item.worksheetId);
    return _.filter(
      controls,
      item =>
        (item.type === 29 ||
          (item.type === 34 && _.includes(['0', '1'], _.get(item, 'advancedSetting.detailworksheettype')))) &&
        !_.includes(existSheet, item.dataSource),
    );
  };

  const [{ availableControls, controlLoading }, setControls] = useSetState({
    availableControls: getSelectableControls(worksheetInfo),
    controlLoading: false,
  });

  const [delIndex, setIndex] = useState(-1);
  const [searchValue, setValue] = useState('');
  const addRelateRef = useRef<HTMLDivElement | null>(null);

  const getPlacement = () => {
    if (addRelateRef.current) {
      const rect = addRelateRef.current.getBoundingClientRect();
      const distanceToBottom = window.innerHeight - rect.bottom;

      if (distanceToBottom < 300) {
        return 'topLeft';
      } else {
        return 'bottomLeft';
      }
    }
    return undefined;
  };

  const getAvailableControls = () => {
    const { worksheetId } = _.last(viewControls as { worksheetId: string }[])!;
    const prevViewControl = _.last(viewControls.slice(0, -1) as { worksheetId: string }[]);
    if (controlLoading) return;
    setValue('');
    setControls({ controlLoading: true });
    worksheetAjax
      .getWorksheetInfo({
        worksheetId,
        getTemplate: true,
        relationWorksheetId: prevViewControl ? prevViewControl.worksheetId : worksheetInfo.worksheetId,
      })
      .then(data => {
        if (_.get(data, 'template.controls')) {
          data.template!.controls = replaceControlsTranslateInfo(data.appId!, worksheetId, data.template!.controls);
        }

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
      const controls: FormControl[] = data.template!.controls;
      const coverControls = filterAndFormatterControls({
        controls: controls.filter((l: FormControl) => isVisible(l)).filter(c => !!c.controlName),
        ////扫码|附件可作为封面
        filter: item => [14, 47].includes(item.type!) || [14, 47].includes(item.sourceControlType!),
      });
      setControls({
        availableControls: getSelectableControls(data),
      });
      updateViewControls(
        viewControls.concat({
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
      );
    });
  };

  const renderRelate = () => {
    if (controlLoading) return <LoadDiv />;
    const filterData = searchValue
      ? availableControls.filter((i: FormControl) => i.controlName!.includes(searchValue))
      : availableControls;
    return (
      <Menu style={{ maxHeight: 300, overflowY: 'auto' }}>
        <InputWrap>
          <Icon icon="search" className="textSecondary Font16" />
          <input
            name="hierarchyRelateMultiSheet"
            autoComplete="off"
            autoFocus
            value={searchValue}
            placeholder={_l('搜索')}
            onChange={e => {
              setValue(e.target.value);
            }}
          />
        </InputWrap>
        {filterData.length > 0 ? (
          <Fragment>
            {filterData.map(item => {
              const { controlId, controlName } = item;
              return (
                <Menu.Item
                  key={controlId}
                  onClick={() => {
                    addViewControl(item);
                  }}
                >
                  <Icon icon="link2" className="textTertiary Font15" />
                  <span style={{ marginLeft: '6px' }} className="controlName Bold">
                    {controlName}
                  </span>
                </Menu.Item>
              );
            })}
          </Fragment>
        ) : (
          <EmptyHint>{_l('没有可选择的关联字段')}</EmptyHint>
        )}
      </Menu>
    );
  };

  return (
    <ControlsWrap>
      <ul>
        {viewControls.map(
          (
            { controlName, worksheetId, worksheetName }: { worksheetId?: string; [key: string]: any },
            index: number,
          ) => {
            return worksheetId === worksheetInfo.worksheetId ? (
              <li className="relateItem">
                <span className="grade textTertiary">{_l('第1级')}</span>
                <Icon icon="1_worksheet" className="textTertiary Font18 mLeft4" />
                <span className="controlName">{worksheetInfo.name}</span>
                <span className="textTertiary">{_l('( 本表 )')}</span>
              </li>
            ) : (
              <li className="relateItem">
                <span className="gradeName textTertiary">{_l('第%0级', index + 1)}</span>
                <div className="controlInfo">
                  <Icon icon="link2" className="textTertiary Font18" />
                  <div className="controlName overflow_ellipsis">{controlName}</div>
                  <div className="sheetName overflow_ellipsis textTertiary">{_l('( 工作表: %0 )', worksheetName)}</div>

                  <VerifyDel
                    visible={delIndex === index}
                    title={_l('删除本级和之后的所有层级')}
                    onVisibleChange={visible => !visible && setIndex(-1)}
                    onCancel={() => {
                      setIndex(-1);
                    }}
                    popupAlign={{
                      offset: [70, 0],
                    }}
                    onDel={() => {
                      if (index <= 1) {
                        updateViewControls([
                          {
                            worksheetId: worksheetInfo.worksheetId,
                            worksheetName: worksheetInfo.name,
                          },
                        ]);
                        setControls({
                          availableControls: getSelectableControls(worksheetInfo),
                        });
                      } else {
                        updateViewControls(viewControls.slice(0, index));
                      }

                      setIndex(-1);
                    }}
                  >
                    <div className="deleteWrap" onClick={() => setIndex(index)}>
                      <Icon icon="delete_12" />
                    </div>
                  </VerifyDel>
                </div>
              </li>
            );
          },
        )}
      </ul>
      <Dropdown
        classNames={{ root: 'addHierarchyRelate' }}
        trigger={['click']}
        popupRender={() => renderRelate()}
        {...optionalPlacement(getPlacement())}
      >
        <div className={'addRelate'} ref={addRelateRef} onClick={getAvailableControls}>
          <Icon icon="add" />
          <span>{_l('下一级关联')}</span>
        </div>
      </Dropdown>
    </ControlsWrap>
  );
}
