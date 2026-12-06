import type { MouseEvent } from 'react';
import { useEffect, useState } from 'react';
import _ from 'lodash';
import { Tooltip } from 'ming-ui/antd-components';
import { handleAdvancedSettingChange } from 'src/pages/widgetConfig/util/setting';
import { DATE_TYPE } from 'src/pages/worksheet/common/ViewConfig/components/fastFilter/config.js';
import { getDaterange } from 'src/pages/worksheet/common/ViewConfig/components/fastFilter/util.js';
import { htmlEncodeReg } from 'src/utils/common';
import { functionSetting, widgetObject } from '../../../../util/advancedSettingBoundary';
import type { DynamicInputProps } from '../dynamicTypes';
import { readDynamicValueSources } from '../dynamicTypes';
import { DynamicInputStyle } from '../styled';
import { Icon } from 'ming-ui';

const ICON_TYPES = [
  { key: 'dynamicsrc', icon: 'icon-lookup', text: _l('查询工作表') },
  { key: 'defaultfunc', icon: 'icon-formula', text: _l('函数计算') },
  { key: 'dynamiccustom', icon: '', text: _l('自定义') },
];

export default function DynamicInput({
  defaultType,
  dynamicData = {},
  queryConfig = {},
  onTriggerClick,
  data = {},
  onChange,
  updateQueryConfigs,
  linkParams,
}: Pick<
  DynamicInputProps,
  | 'defaultType'
  | 'dynamicData'
  | 'queryConfig'
  | 'onTriggerClick'
  | 'data'
  | 'onChange'
  | 'updateQueryConfigs'
  | 'linkParams'
>) {
  const current = _.find(ICON_TYPES, item => item.key === defaultType);
  const name = `<span>：${htmlEncodeReg(_.get(queryConfig, 'sourceName'))}</span>`;
  const [sourceName, setSourceName] = useState(name);

  useEffect(() => {
    setSourceName(name);
    if (defaultType === 'dynamicsrc') {
      if (!(_.get(queryConfig, 'templates[0].controls') || []).length) {
        const com = `：<span class="Red">${_l('已删除')}</span>`;
        setSourceName(com);
      }
    }
  }, [data.controlId, dynamicData]);

  const handleDelete = (e: MouseEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (defaultType === 'dynamicsrc') {
      onChange(handleAdvancedSettingChange(data, { dynamicsrc: '', defaulttype: '' }));
      updateQueryConfigs?.(functionSetting(dynamicData));
    } else if (defaultType === 'dynamiccustom') {
      onChange(handleAdvancedSettingChange(data, { defsource: JSON.stringify([]), defaulttype: '' }));
    } else if (defaultType === 'defaultfunc') {
      onChange(handleAdvancedSettingChange(data, { defaultfunc: '', defaulttype: '', defsource: '' }));
    }
  };

  const sources = readDynamicValueSources(data);
  const isLinkParams = sources.some(o => o.rcid === 'url');
  const isDYDateTime = sources.some(o => o.rcid === 'dateRange');

  if (isLinkParams || isDYDateTime) {
    return (
      <DynamicInputStyle className="">
        {sources.map((o, index) => {
          if (isLinkParams) {
            const isDel = typeof o.cid !== 'string' || !(linkParams || []).includes(o.cid);
            return (
              <span key={index} className={isDel ? 'Red' : ''}>
                {!isDel ? o.cid : _l('该参数已删除')}
              </span>
            );
          }

          if (isDYDateTime) {
            const info = _.flattenDeep(DATE_TYPE).find(it => it.value == Number(o.cid));
            const isDel = !info || !(getDaterange(data.advancedSetting || {}) || []).includes(o.cid);
            return (
              <span key={index} className={isDel ? 'Red' : ''}>
                {!isDel ? info?.text : _l('已删除')}
              </span>
            );
          }
          return undefined;
        })}
        <Tooltip title={_l('清除')}>
          <div
            className="delete"
            onClick={() => {
              onChange(handleAdvancedSettingChange(data, { defsource: JSON.stringify([]) }));
            }}
          >
            <Icon icon="cancel" />
          </div>
        </Tooltip>
      </DynamicInputStyle>
    );
  }

  return (
    <DynamicInputStyle onClick={onTriggerClick}>
      <div className={`text ${widgetObject(dynamicData) && dynamicData['status'] === -1 ? 'error' : ''}`}>
        {current?.icon && <i className={`${current?.icon} Font16 mRight10 textSecondary`} />}
        <span className="Bold flex overflow_ellipsis">
          {current?.text}
          {defaultType === 'dynamicsrc' && <span dangerouslySetInnerHTML={{ __html: sourceName }}></span>}
        </span>
      </div>
      <div className="options">
        <Tooltip title={_l('清除')}>
          <div className="delete" onClick={handleDelete}>
            <Icon icon="cancel" />
          </div>
        </Tooltip>
        <div className="edit">
          <Icon icon="edit" />
        </div>
      </div>
    </DynamicInputStyle>
  );
}
