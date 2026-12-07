import type { FormControl } from 'src/utils/controlTypes';
import { Fragment, useState } from 'react';
import update from 'immutability-helper';
import _ from 'lodash';
import styled from 'styled-components';
import { Dropdown, Icon } from 'ming-ui';
import { DEFAULT_CONFIG } from 'src/pages/widgetConfig/config/widget';
import { enumWidgetType, getIconByType } from 'src/pages/widgetConfig/util';
import { WHOLE_SIZE } from '../../../config/Drag';
import { SettingItem } from '../../../styled';
import ConfigRelate from '../relateSheet/ConfigRelate';

const SaveWrap = styled(Dropdown)`
  .Item-content {
    display: flex;
    align-items: center;
    .itemText {
      padding-left: var(--space-4);
    }
    i {
      font-size: var(--font-lg) !important;
      margin-right: 10px;
    }
  }
`;

const SAVE_TYPES = [2, 6, 15, 46, 9, 10, 29];

const getDropData = () => {
  return SAVE_TYPES.map(type => {
    const ENUM_TYPE = enumWidgetType[type];
    const info = (DEFAULT_CONFIG[ENUM_TYPE as keyof typeof DEFAULT_CONFIG] || {}) as { widgetName?: string };
    return {
      text: info.widgetName,
      iconName: getIconByType(type),
      value: type,
    };
  });
};

export default function CustomSaveConfig(props: { saveType?: number | string | undefined; setState: (...args: any[]) => void; [key: string]: any }) {
  const { saveType = 2, globalSheetInfo = {}, setState } = props;
  const [visible, setVisible] = useState(false);

  return (
    <Fragment>
      <SettingItem>
        <div className="settingItemTitle">{_l('存储类型')}</div>
        <SaveWrap
          border
          showItemTitle={false}
          data={getDropData()}
          value={saveType}
          renderTitle={(data: { text?: string; value?: number | string; iconName?: string; [key: string]: any }) => {
            return (
              <div className="flexCenter">
                <Icon icon={data.iconName} className="Font16 mRight6 textTertiary" />
                <span className="flex">{data.text}</span>
              </div>
            );
          }}
          onChange={(value: number | string | undefined) => {
            if (value === saveType) return;
            if (value === 29) {
              setVisible(true);
            } else {
              setState({ saveType: value });
            }
          }}
        />
      </SettingItem>

      {visible && (
        <ConfigRelate
          {...props}
          onOk={({ sheetId, control, sheetName }: { sheetId: string; control: FormControl; sheetName?: string }) => {
            let para: FormControl & { relateSelf?: boolean } = { dataSource: sheetId, size: WHOLE_SIZE };

            // 关联本表
            if (sheetId === globalSheetInfo.worksheetId) {
              para = { ...para, controlName: _l('父'), enumDefault2: 0, relateSelf: true };
            } else {
              para = sheetName ? { ...para, controlName: sheetName } : para;
            }

            // 使用关联控件
            if (!_.isEmpty(control)) {
              para = update(control, { advancedSetting: { hide: { $set: '' } } });
            }

            setState({ saveType: 29, saveInfo: para });
            setVisible(false);
          }}
          deleteWidget={() => setVisible(false)}
        />
      )}
    </Fragment>
  );
}
