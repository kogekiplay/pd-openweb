import { getControlIcon } from '../../../../core/utils';
import Dropdown from '../../../Dropdown';
import type { FormControl } from 'src/utils/controlTypes';

type FieldDropdownProps = {
  controls: FormControl[];
  selectedFields?: FormControl[];
  addSelectedField: (control: FormControl) => void;
};

const SelectFieldDropdown = (props: FieldDropdownProps) => {
  const { controls, selectedFields, addSelectedField } = props;
  const selectedIdSet = new Set((selectedFields || []).map(item => item.controlId));
  // 剩余字段
  const remainingControls = (controls || []).filter(control => !selectedIdSet.has(control.controlId));

  return (
    <Dropdown
      {...({
        disabled: !remainingControls.length,
        data: remainingControls,
        getKey: (item: FormControl) => item.controlId,
        getIcon: (item: FormControl) => getControlIcon(item),
        getSubIcon: (item: FormControl) => (item.attribute === 1 ? 'ic_title' : null),
        getLabel: (item: FormControl) => item.controlName,
        onSelect: addSelectedField,
        triggerText: _l('添加'),
        searchPlaceholder: _l('搜索字段'),
        emptyText: _l('没有可选的字段'),
      } as unknown as import('react').ComponentProps<typeof Dropdown>)}
    />
  );
};

export default SelectFieldDropdown;
