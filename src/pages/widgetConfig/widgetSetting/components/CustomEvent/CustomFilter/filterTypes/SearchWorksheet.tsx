import type { FormControl } from 'src/utils/controlTypes';
import { useSetState } from 'react-use';
import _ from 'lodash';
import { DYNAMIC_FROM_MODE } from '../../../DynamicDefaultValue/config';
import SearchWorksheetDialog from '../../../SearchWorksheet/SearchWorksheetDialog';

type FilterData = { valueType?: number | undefined; spliceType?: number | undefined; advancedSetting?: { dynamicsrc?: string } };
type SearchWorksheetProps = {
  filterData?: FilterData | undefined;
  data: FormControl;
  customQueryConfig?: { id: string }[] | undefined;
  handleOk: (data: FilterData) => void;
  [key: string]: unknown;
};

export default function SearchWorksheet(props: SearchWorksheetProps) {
  const { filterData = {}, data, customQueryConfig = [], handleOk } = props;
  const { valueType, advancedSetting = {}, spliceType } = filterData;

  const dynamicData = safeParse(advancedSetting.dynamicsrc || '{}');
  const queryConfig = _.find(customQueryConfig, q => q.id === _.get(dynamicData, 'id')) || {};

  const [{ visible }, setState] = useSetState({
    visible: true,
  });

  if (!visible) return null;

  return (
    <SearchWorksheetDialog
      {...props}
      data={{ ...data, advancedSetting }}
      dynamicData={dynamicData}
      queryConfig={queryConfig}
      customTitle={_l('配置查询工作表条件')}
      from={DYNAMIC_FROM_MODE.CUSTOM_EVENT}
      onChange={(newData: { advancedSetting: { dynamicsrc?: string; defaulttype?: string } }) => {
        handleOk({
          valueType,
          spliceType,
          advancedSetting: _.pick(newData.advancedSetting, ['dynamicsrc', 'defaulttype']),
        });
      }}
      onClose={() => setState({ visible: false })}
    />
  );
}
