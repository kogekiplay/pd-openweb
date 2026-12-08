import { Fragment, useState } from 'react';
import { Checkbox, Icon } from 'ming-ui';
import { getAdvanceSetting, handleAdvancedSettingChange } from '../../../../util/setting';
import SubListSummaryWidget from './SubListSummaryWidget';
import type { FormControl } from 'src/utils/controlTypes';

export default function SubListStatisticsConfig(props: { controls: FormControl[]; [key: string]: any }) {
  const { data, controls, onChange } = props;
  const { openstatistics, statisticsseting, layercontrolid } = getAdvanceSetting(data);
  const [visible, setVisible] = useState(false);
  const hasStatisticsSetting = safeParse(statisticsseting || '[]').length > 0;

  if (layercontrolid) return null;

  return (
    <Fragment>
      <div className="labelWrap labelBetween">
        <Checkbox
          className="allowSelectRecords"
          size="small"
          text={_l('显示统计行')}
          checked={openstatistics === '1'}
          onClick={(checked: boolean) => {
            if (!checked) setVisible(true);
            onChange(
              handleAdvancedSettingChange(data, {
                openstatistics: checked ? '0' : '1',
                ...(checked && statisticsseting ? { statisticsseting: '' } : {}),
              }),
            );
          }}
        />
        {openstatistics === '1' && (
          <Icon
            icon="settings"
            className={`${hasStatisticsSetting ? 'colorPrimary' : 'textTertiary'} Font16 Hand Right hoverColorPrimary`}
            onClick={() => setVisible(true)}
          />
        )}
      </div>
      {visible && <SubListSummaryWidget {...props} controls={controls} onClose={() => setVisible(false)} />}
    </Fragment>
  );
}
