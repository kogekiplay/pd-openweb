import type { FilterCondition } from 'worksheet/common/WorkSheetFilter/model';
import { Popup } from 'antd-mobile';
import { QuickFilter } from 'mobile/RecordList/QuickFilter';
import type { FormControl } from 'src/utils/controlTypes';

interface QuickFilterViewProps {
  controls?: FormControl[] | undefined;
  worksheetInfo?: { worksheetId?: string; projectId?: string; appId?: string } | undefined;
  fastFilters?: FilterCondition[] | undefined;
  quickFilters?: FilterCondition[] | undefined;
  view?: { viewId?: string | undefined; advancedSetting?: Record<string, string> | undefined } | undefined;
  filtersVisible: boolean;
  onChangeFiltersVisible: (visible: boolean) => void;
  onChangeQuickFilter: (filters: FilterCondition[]) => void;
}

export default function QuickFilterView(props: QuickFilterViewProps) {
  const {
    controls = [],
    worksheetInfo = {},
    fastFilters = [],
    view,
    filtersVisible,
    onChangeFiltersVisible,
    onChangeQuickFilter,
  } = props;
  return (
    <Popup
      bodyStyle={{
        borderRadius: '14px 0 0 14px',
        overflow: 'hidden',
      }}
      position="right"
      visible={filtersVisible}
      onMaskClick={() => onChangeFiltersVisible(!filtersVisible)}
      onClose={() => onChangeFiltersVisible(!filtersVisible)}
    >
      {!!controls.length && (
        <QuickFilter
          base={{ worksheetId: worksheetInfo.worksheetId }}
          view={view}
          filterText={false}
          projectId={worksheetInfo.projectId}
          appId={worksheetInfo.appId}
          worksheetId={worksheetInfo.worksheetId}
          filters={fastFilters}
          controls={controls}
          onHideSidebar={() => onChangeFiltersVisible(false)}
          updateQuickFilter={onChangeQuickFilter}
        />
      )}
    </Popup>
  );
}
