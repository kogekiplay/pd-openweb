import { useState } from 'react';
import _ from 'lodash';
import styled from 'styled-components';
import { v4 as uuidv4 } from 'uuid';
import { Dialog } from 'ming-ui';
import worksheetAjax from 'src/api/worksheet';
import { DEFAULT_DATA } from 'src/pages/widgetConfig/config/widget';
import { SYS } from 'src/pages/widgetConfig/config/widget';
import { enumWidgetType } from 'src/pages/widgetConfig/util';
import WidgetBase from 'src/pages/widgetConfig/widgetSetting/components/WidgetBase';
import './index.less';
import type { FormControl } from 'src/utils/controlTypes';

const Wrap = styled.div(
  ({ height }) => `
  #widgetConfigSettingWrap {
    height: ${height}px;
    width: 100%;
    border-left: none;
    margin-top: -20px;
    .settingContentWrap {
      width: 100%;
      height: 100%;
      overflow: auto;
      padding: 0;
    }
  }
  .settingItemTitle{
    justify-content: space-between;
  }
`,
);

type SavedControl = FormControl & { controlId: string };

// Callers merge the saved worksheet controls with system fields, which also carry persisted IDs.
interface SavedControls extends Array<SavedControl> {
  concat(...items: (FormControl | ConcatArray<FormControl>)[]): SavedControls;
}

interface AddControlProps {
  controls?: FormControl[] | undefined;
  setVisible(visible: boolean): void;
  visible: boolean;
  type?: number | undefined;
  addName?: string | undefined;
  onAdd(controls: SavedControls): void;
  enumType: keyof typeof DEFAULT_DATA;
  title?: string | undefined;
  worksheetId?: string | undefined;
  onChange?(controlId: string): void;
}

export default function AddControlDiaLog(params: AddControlProps) {
  const { controls = [], setVisible, visible, type, addName, onAdd, enumType, title, worksheetId, onChange }= params;
  let initData = {
    ...DEFAULT_DATA[enumType],
    type: type || enumWidgetType[enumType],
    controlId: uuidv4(),
  };
  const [data, setData] = useState<FormControl>(addName ? { ...initData, controlName: addName } : initData);
  const widgetProps = {
    activeWidget: data,
    data,
    widgets: controls,
    onChange: (obj: FormControl) => {
      setData({ ...data, ...obj });
    },
    allControls: controls, // genControlsByWidgets(widgets),
    // 全局表信息
    type, //传入的type
    quickAddControl: true,
  };

  const onSave = () => {
    const row = controls.reduce((lastRow, { controlId, row }) => {
      if ((controlId && SYS.includes(controlId)) || typeof row !== 'number' || !Number.isInteger(row) || row < 0) {
        return lastRow;
      }
      return Math.max(lastRow, row);
    }, -1);
    const control = { ...data, row: row + 1 };
    worksheetAjax
      .addWorksheetControls({
        worksheetId: worksheetId,
        controls: [_.omit(control, ['controlId'])],
      })
      .then(({ msg }) => {
        const controlId = msg.split(':')[0]!;
        onAdd(controls.concat({ ...control, controlId }) as SavedControls);
        onChange && onChange(controlId);
        setVisible(false);
      });
  };

  return (
    <Dialog
      title={title}
      width={360}
      okText={_l('确定')}
      cancelText={_l('取消')}
      className="quickAddControlDialog"
      headerClass="quickAddControlDialogTitle"
      bodyClass="quickAddControlDialogCon"
      onCancel={() => setVisible(false)}
      onOk={() => {
        onSave();
      }}
      visible={visible}
      updateTrigger="false"
    >
      <Wrap height={!widgetProps.type ? 135 : 88}>
        <WidgetBase {...widgetProps} />
      </Wrap>
    </Dialog>
  );
}
