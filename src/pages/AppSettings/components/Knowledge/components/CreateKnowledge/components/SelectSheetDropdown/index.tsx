import { useMemo } from 'react';
import Dropdown from '../../../Dropdown';
import { useCreateKnowledgeStore } from '../../index';
import { addSelectedWorksheet } from '../../store/actions';
import { useSheetList } from './useSheetList';

type SheetOption = { worksheetId: string; worksheetName: string } & Record<string, ApiPayload>;

const SelectSheetDropdown = () => {
  const { state, dispatch } = useCreateKnowledgeStore() as {
    state: Parameters<typeof useSheetList>[0] & { activeScheme?: { id: string } };
    dispatch: Parameters<typeof addSelectedWorksheet>[0];
  };
  const { appId, selectedWorksheetList, activeScheme, allWorksheetList } = state;

  const { list } = useSheetList({
    appId,
    selectedWorksheetList,
    allWorksheetList,
    dispatch,
  });

  const disabled = useMemo(() => !activeScheme?.id, [activeScheme]);

  return (
    <Dropdown
      {...({
        disabled: disabled,
        data: list,
        getKey: (item: SheetOption) => item.worksheetId,
        getLabel: (item: SheetOption) => item.worksheetName,
        onSelect: (item: SheetOption) => addSelectedWorksheet(dispatch, item),
        triggerText: _l('工作表'),
        searchPlaceholder: _l('搜索工作表'),
        emptyText: _l('无可选工作表'),
      } as unknown as import('react').ComponentProps<typeof Dropdown>)}
    />
  );
};

export default SelectSheetDropdown;
