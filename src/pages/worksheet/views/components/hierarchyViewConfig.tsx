import { useSetState } from 'react-use';
import { Dropdown, Menu } from 'antd';
import _ from 'lodash';
import styled from 'styled-components';
import { Icon, RadioGroup } from 'ming-ui';
import worksheetAjax from 'src/api/worksheet';
import { Button } from 'worksheet/styled';
import { InfoWrap, SettingItem } from 'src/pages/widgetConfig/styled';
import type { FormControl } from 'src/utils/controlTypes';

const RELATE_TYPE = [
  { text: _l('本表关联'), value: 0 },
  { text: _l('多表关联'), value: 1 },
];
const VerifyButton = styled(Button)`
  margin-top: var(--space-3);
`;
const HierarchyViewConfigWrap = styled.div`
  padding: 0 var(--space-8) var(--space-8) var(--space-8);
  .multiSheetRelate {
    .grade {
      margin-right: 30px;
    }
    .controlName {
      margin: 0 var(--space-1) 0 var(--space-3);
      color: var(--color-text-title);
    }
    li {
      display: flex;
      margin-top: 10px;
      align-items: center;
      line-height: 36px;

      .controlInfo {
        width: 260px;
        position: relative;
        background-color: var(--color-background-secondary);
        margin-left: var(--space-5);
        border-radius: var(--radius-sm);
      }
      .addRelate {
        width: 280px;
        color: var(--color-primary-text);
        font-weight: bold;
      }
      .deleteWrap {
        position: absolute;
        top: 0;
        right: -24px;
      }
    }
  }
`;

interface HierarchySheet {
  worksheetId?: string | undefined;
  name?: string | undefined;
  template?: { controls?: FormControl[] | undefined } | undefined;
}

export default function HierarchyViewConfig({ fields, handleSelect, currentSheetInfo }: {
  fields: { text?: string | undefined; value?: string | undefined }[];
  handleSelect(controlId: string): void;
  currentSheetInfo: HierarchySheet;
}) {
  // 可选控件为关联表且关联他表
  const getSelectableControls = (sheetInfo: HierarchySheet) => {
    const { controls = [] }: { controls?: FormControl[] | undefined } = _.get(sheetInfo, 'template') || {};
    return _.filter(controls, item => item.type === 29 && item.dataSource !== currentSheetInfo.worksheetId);
  };

  const [{ relateType, currentRelate, multiRelate }, setRelate] = useSetState({
    relateType: 0,
    currentRelate: '',
    multiRelate: [] as FormControl[],
  });
  const [{ selectableControls, selectableSheet }, setSelectable] = useSetState({
    selectableControls: getSelectableControls(currentSheetInfo),
    selectableSheet: currentSheetInfo,
  });

  const isRelateCurrentSheet = relateType === 0;

  const getNextGradeControls = (...para: { worksheetId?: string | undefined; appId?: string | undefined }[]) => {
    worksheetAjax.getWorksheetInfo({ ...para, getTemplate: true }).then(data => {
      setSelectable({ selectableControls: getSelectableControls(data), selectableSheet: data });
    });
  };

  const renderRelate = () => {
    return (
      <Menu>
        {selectableControls.map(item => {
          const { appId, controlId, dataSource, controlName } = item;
          return (
            <Menu.Item
              key={controlId}
              onClick={() => {
                setRelate({ multiRelate: multiRelate.concat(item) });
                getNextGradeControls({ worksheetId: dataSource, appId });
              }}
            >
              <Icon icon="close" />
              <span className="controlName">{controlName}</span>
              <span>{_l('工作表: %0', selectableSheet.name)}</span>
            </Menu.Item>
          );
        })}
      </Menu>
    );
  };

  return (
    <HierarchyViewConfigWrap>
      <SettingItem>
        <div className="settingItemTitle">{_l('层级结构关系')}</div>
        <RadioGroup
          data={RELATE_TYPE}
          checkedValue={relateType}
          onChange={value => {
            if (value !== undefined) setRelate({ relateType: value });
          }}
        />
      </SettingItem>
      <SettingItem>
        <div className="settingItemTitle">
          {isRelateCurrentSheet ? _l('本表关联字段') : _l('选择与上一级工作表关联的字段')}
        </div>
        {relateType === 0 ? (
          <div className="currentSheetRelate">
            {fields.length > 0 ? (
              <Dropdown
                {...({ placeholder: _l('选择'), value: currentRelate, data: fields, onChange: (value: string) => setRelate({ currentRelate: value }) } as import('antd').DropdownProps)}
              />
            ) : (
              <InfoWrap>{_l('当前工作表中没有符合的字段，将自动为您添加一个')}</InfoWrap>
            )}
          </div>
        ) : (
          <ul className="multiSheetRelate">
            <li>
              <span className="grade textTertiary">{_l('第一级')}</span>
              <Icon icon="1_worksheet" className="textTertiary Font15" />
              <span className="controlName">{currentSheetInfo.name}</span>
              <span className="textTertiary">{_l('( 本表 )')}</span>
            </li>
            {multiRelate.map((item, index) => (
              <li key={index}>
                <span className="textTertiary">{_l('第%0级', index + 2)}</span>
                <div className="controlInfo">
                  <Icon icon="link_worksheet" />
                  <span className="controlName">{item.controlName}</span>
                  <span>{_l('工作表: %0', 'a')}</span>
                  <div
                    className="deleteWrap"
                    onClick={() => setRelate({ multiRelate: multiRelate.slice(0, index + 1) })}
                  >
                    <Icon icon="delete_12" />
                  </div>
                </div>
              </li>
            ))}
            {selectableControls.length > 0 && (
              <Dropdown trigger={['click']} popupRender={() => renderRelate()} placement="bottomLeft">
                <li className="addRelate">
                  <Icon icon="add" />
                  <span>{_l('下一级关联')}</span>
                </li>
              </Dropdown>
            )}
          </ul>
        )}
      </SettingItem>
      <VerifyButton onClick={() => handleSelect(currentRelate)}>{_l('确认')}</VerifyButton>
    </HierarchyViewConfigWrap>
  );
}
