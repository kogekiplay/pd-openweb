import { Fragment } from 'react';
import _ from 'lodash';
import { Checkbox, Icon } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import { getAdvanceSetting, handleAdvancedSettingChange, updateConfig } from '../../../../util/setting';
import SetHiddenControls from '../components/SetHiddenControls';
import SubListStatisticsConfig from '../components/SubListStatisticsConfig';
import type { FormControl } from 'src/utils/controlTypes';

interface SubListSheetConfig {
  mode?: string;
  sheetInfo?: {
    template?: { controls?: FormControl[] };
    relationControls?: FormControl[];
  };
}

interface SubListConfigProps {
  data: FormControl;
  onChange: (change: Partial<FormControl>) => void;
}

export default function SubListConfig(props: SubListConfigProps) {
  const { data, onChange } = props;
  const { controlId = [], strDefault } = data;
  const { showcount = '0', layercontrolid } = getAdvanceSetting(data);
  const { mode, sheetInfo = {} } =
    (window as unknown as { subListSheetConfig: Record<string, SubListSheetConfig> }).subListSheetConfig[controlId as string] || {};
  const [isHiddenOtherViewRecord] = (strDefault || '000').split('');
  const controls = (_.get(sheetInfo, 'template.controls') || _.get(sheetInfo, 'relationControls')) as FormControl[];

  return (
    <Fragment>
      {!layercontrolid && (
        <Fragment>
          <div className="labelWrap">
            <Checkbox
              className="allowSelectRecords"
              size="small"
              text={_l('显示计数')}
              checked={showcount !== '1'}
              onClick={(checked: boolean) =>
                onChange(
                  handleAdvancedSettingChange(data, {
                    showcount: checked ? '1' : '0',
                  }),
                )
              }
            >
              <Tooltip placement="bottom" title={_l('在表单中显示子表的数量')}>
                <Icon icon="help" className="textDisabled Font15 mLeft5 pointer" />
              </Tooltip>
            </Checkbox>
          </div>
          <SubListStatisticsConfig {...props} controls={controls} />
        </Fragment>
      )}
      {mode === 'relate' && (
        <Fragment>
          {!layercontrolid && (
            <div className="labelWrap">
              <Checkbox
                size="small"
                text={_l('按用户权限访问')}
                checked={!!+isHiddenOtherViewRecord!}
                onClick={(checked: boolean) => {
                  onChange({
                    strDefault: updateConfig({
                      config: strDefault,
                      value: +!checked,
                      index: 0,
                    } as { config?: string | undefined }),
                  });
                }}
              >
                <Tooltip
                  placement="bottom"
                  title={
                    <span>
                      {_l(
                        '未勾选时，用户可查看、编辑所有明细。勾选后，按照用户在实体工作表中配置的权限生效，包含对明细的新增、查看，编辑，删除；以及对字段的可见、编辑权限',
                      )}
                    </span>
                  }
                >
                  <Icon icon="help" className="textDisabled Font15 mLeft5 pointer" />
                </Tooltip>
              </Checkbox>
            </div>
          )}

          <SetHiddenControls {...props} controls={controls} />
        </Fragment>
      )}
    </Fragment>
  );
}
