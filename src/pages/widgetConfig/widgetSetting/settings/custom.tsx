import _ from 'lodash';
import { getAdvanceSetting } from 'src/pages/widgetConfig/util/setting';
import { AddCustomDialog } from '../components/CustomWidget';
import { openDevelopWithAI } from '../components/DevelopWithAI';

type CustomControl = import('src/utils/controlTypes').FormControl;
interface CustomControlProps {
  data: CustomControl;
  globalSheetInfo?: { worksheetId?: string | undefined } | undefined;
  saveControls: (options: { refresh: boolean; actualWidgets: CustomControl[][] }) => void;
  onChange: (data: CustomControl, done: (widgets: CustomControl[][]) => void) => void;
  deleteWidget: (controlId: string | undefined) => void;
  from?: string | undefined;
}

export default function Custom(props: CustomControlProps) {
  const { data, globalSheetInfo = {}, saveControls, onChange, deleteWidget, from } = props;
  const { customtype } = getAdvanceSetting(data);

  if (!customtype && from !== 'subList') {
    return (
      <AddCustomDialog
        {...props}
        onCancel={() => deleteWidget(data.controlId)}
        onOk={(nextData: CustomControl, saveInfo: { relateSelf?: boolean } = {}) => {
          onChange(nextData, widgets => {
            // 关联本表
            if (saveInfo.relateSelf) {
              saveControls({ refresh: true, actualWidgets: widgets });
            }

            openDevelopWithAI({
              worksheetId: globalSheetInfo.worksheetId,
              control: nextData,
              defaultCode: '',
              rest: {
                ...props,
                data: nextData,
                allControls: _.flatten(widgets),
              },
            });
          });
        }}
      />
    );
  }

  return null;
}
