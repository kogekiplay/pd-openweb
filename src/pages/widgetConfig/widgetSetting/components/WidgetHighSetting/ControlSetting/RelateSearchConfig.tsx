import { Fragment } from 'react';
import _ from 'lodash';
import { Checkbox, Icon } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import { getAdvanceSetting, updateConfig } from '../../../../util/setting';
import SubListStatisticsConfig from '../components/SubListStatisticsConfig';
import type { FormControl } from 'src/utils/controlTypes';

export default function RelateSearchConfig(props: { data: FormControl; onChange: (data: Partial<FormControl>) => void }) {
  const { data, onChange } = props;
  const { controlId, relationControls = [], strDefault } = data;
  const [isHiddenOtherViewRecord] = (strDefault || '000').split('');
  const { controls = [] } = (window as unknown as Window & { subListSheetConfig: Record<string, { controls?: FormControl[] }> }).subListSheetConfig[controlId!] || {};
  const statisticsControls = controls.length ? controls : relationControls;
  const { showtype } = getAdvanceSetting(data);
  const isList = _.includes(['2', '5', '6'], showtype);

  return (
    <Fragment>
      <div className="labelWrap">
        <Checkbox
          className="allowSelectRecords"
          size="small"
          checked={!!+isHiddenOtherViewRecord!}
          onClick={(checked: boolean) => {
            onChange({
              strDefault: (updateConfig as (options: { config: string | undefined; value: number; index: number }) => string)({
                config: strDefault,
                value: +!checked,
                index: 0,
              }),
            });
          }}
        >
          <span style={{ marginRight: '6px' }}>{_l('按用户权限过滤')}</span>
          <Tooltip
            placement="bottom"
            title={
              <span>
                {_l('未勾选时，用户可查看所有查询结果。勾选后，按照用户对数据的权限查看，隐藏无权限的数据或字段')}
              </span>
            }
          >
            <Icon icon="help" className="textTertiary Font16 mLeft5 pointer" />
          </Tooltip>
        </Checkbox>
      </div>
      {isList && <SubListStatisticsConfig {...props} controls={statisticsControls} />}
    </Fragment>
  );
}
