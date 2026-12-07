import { Dropdown } from 'antd';
import { Icon } from 'ming-ui';
import { isEmptyValue } from 'src/utils/control';
import { DropdownPlaceholder } from '../styled';
import OtherField from '../widgetSetting/components/DynamicDefaultValue/components/OtherField';
import SelectFields from '../widgetSetting/components/DynamicDefaultValue/components/SelectFields';

type DropdownSelectFieldsProps = {
  data: React.ComponentProps<typeof SelectFields>['data'];
  value?: unknown;
  placeholder?: React.ReactNode;
  onChange: NonNullable<React.ComponentProps<typeof SelectFields>['onClick']>;
  dynamicValue?: NonNullable<React.ComponentProps<typeof OtherField>['item']>[] | undefined;
  [key: string]: unknown;
};

export default function DropdownSelectFields(props: DropdownSelectFieldsProps) {
  const { value, placeholder, onChange, dynamicValue = [] } = props;

  const renderPlaceholder = () => {
    if (isEmptyValue(value)) return <div className="placeholder">{placeholder || _l('请选择')}</div>;
    return (
      <div className="text">
        <OtherField className="mTop0" {...props} item={dynamicValue[0]} />
      </div>
    );
  };

  return (
    <Dropdown
      trigger={['click']}
      placement={window.innerHeight < 700 ? 'top' : 'bottom'}
      popupRender={() => <SelectFields from={13} {...props} onClick={obj => onChange(obj)} />}
    >
      <DropdownPlaceholder>
        {renderPlaceholder()}
        <Icon icon="arrow-down-border" className="Font14 textTertiary" />
      </DropdownPlaceholder>
    </Dropdown>
  );
}
