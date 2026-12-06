import { Steps } from 'ming-ui';
import Dropdown from './dropdown';

interface Props {
  disabled?: boolean | undefined;
  advancedSetting?: { showtype?: string; direction?: string; [key: string]: unknown } | undefined;
  value?: string | undefined;
  options?: { key: string; value: string; color?: string }[] | undefined;
  enumDefault2?: number | undefined;
  onChange: (value: string) => void;
  [key: string]: unknown;
}

const DropdownWidgets = (props: Props) => {
  const {
    disabled,
    advancedSetting: { showtype, direction } = {},
    value,
    options = [],
    enumDefault2,
    onChange = () => {},
  } = props;

  if (showtype === '2') {
    return (
      <Steps
        from="recordInfo"
        direction={direction}
        value={JSON.parse(value || '[]')[0]}
        disabled={disabled}
        data={{ options, enumDefault2 }}
        onChange={(value: string) => {
          onChange(JSON.stringify(value ? [value] : []));
        }}
      />
    );
  }

  return <Dropdown {...props} />;
};

export default DropdownWidgets;
