import { Fragment, useState } from 'react';
import _ from 'lodash';
import { Checkbox, Icon } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import { handleAdvancedSettingChange } from '../../../../util/setting';
import AssignValue from '../../OptionList/AssignValue';

type DropControl = import('src/utils/controlTypes').FormControl;
interface DropConfigProps {
  data: DropControl;
  onChange: (patch: Partial<DropControl>) => void;
  fromPortal?: boolean | undefined;
}

export default function DropConfig(props: DropConfigProps) {
  const { data, onChange, fromPortal } = props;
  const [visible, setVisible] = useState(false);
  const {
    type,
    dataSource,
    advancedSetting: { showtype, allowadd, checktype, readonlyshowall, showselectall } = {},
    options = [],
    enumDefault,
  } = data;

  const hasScore = _.find(options, (i: Partial<NonNullable<DropControl['options']>[number]> = {}) => _.isNumber(i.score));

  return (
    <Fragment>
      {!dataSource && !fromPortal && (
        <div className="labelWrap" style={{ justifyContent: 'space-between' }}>
          <Checkbox
            size="small"
            checked={!!enumDefault}
            onClick={(checked: boolean) => {
              if (checked) {
                onChange({ enumDefault: +checked });
              } else {
                setVisible(true);
              }
            }}
          >
            <span>{_l('为选项赋分值')}</span>
          </Checkbox>
          {!!enumDefault && (
            <div className="pointer textSecondary hoverColorPrimary" onClick={() => setVisible(true)}>
              {hasScore && <span className="mRight6">{_l('已设置')}</span>}
              <span className="icon-settings Font15"></span>
            </div>
          )}
        </div>
      )}
      {visible && (
        <AssignValue
          options={options}
          colorful={data.enumDefault2 === 1}
          enableScore={enumDefault === 1}
          onOk={({ options, enableScore }: { options: NonNullable<DropControl['options']>; enableScore: boolean }) => {
            onChange({ options, enumDefault: +enableScore });
            setVisible(false);
          }}
          onCancel={() => setVisible(false)}
        />
      )}
      {(type === 9 || (type === 10 && checktype !== '1')) && (
        <div className="labelWrap">
          <Checkbox
            size="small"
            checked={readonlyshowall === '1'}
            onClick={(checked: boolean) => onChange(handleAdvancedSettingChange(data, { readonlyshowall: checked ? '0' : '1' }))}
          >
            <span>{_l('只读时显示全部选项')}</span>
          </Checkbox>
        </div>
      )}
      {((type === 11 && showtype !== '2') || (type === 10 && checktype === '1')) && (
        <div className="labelWrap">
          <Checkbox
            size="small"
            checked={allowadd === '1'}
            onClick={(checked: boolean) => onChange(handleAdvancedSettingChange(data, { allowadd: checked ? '0' : '1' }))}
          >
            <span>{_l('允许用户增加选项')}</span>
            <Tooltip
              placement="bottom"
              title={_l(
                '勾选后，用户填写时可输入不在备选项中的内容，并添加至选项列表。若不勾选，通过工作流、API写入、批量导入等操作仍可将新的选项添加至选项列表。',
              )}
            >
              <Icon icon="help" className="tipsIcon textTertiary Font16 pointer" />
            </Tooltip>
          </Checkbox>
        </div>
      )}
      {type === 10 && (
        <div className="labelWrap">
          <Checkbox
            size="small"
            checked={showselectall === '1'}
            onClick={(checked: boolean) => onChange(handleAdvancedSettingChange(data, { showselectall: checked ? '0' : '1' }))}
          >
            <span>{_l('显示全选操作')}</span>
          </Checkbox>
        </div>
      )}
    </Fragment>
  );
}
