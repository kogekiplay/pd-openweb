import { Fragment } from 'react';
import cx from 'classnames';
import _ from 'lodash';
import { Checkbox, Dropdown, Icon } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import { SettingItem } from 'src/pages/widgetConfig/styled';
import { DISPLAY_FROZEN_LIST } from '../../../config/setting';
import { getAdvanceSetting, handleAdvancedSettingChange } from '../../../util/setting';
import TableConfig from './component/TableConfig';
import TitleWrapConfig from './component/TitleWrapConfig';
import TreeTableLevel from './component/TreeTableLevel';

export default function RelateStyle(props: {
  data: import('src/utils/controlTypes').FormControl;
  onChange: (data: ApiPayload) => void;
}) {
  const { data, onChange } = props;
  const {
    alternatecolor = '1',
    allowedit = '1',
    layercontrolid,
    showtype,
    hidenumber,
    direction = '0',
    querytype,
    openstatistics,
  } = getAdvanceSetting(data);
  const freezeIds = getAdvanceSetting(data, 'freezeids') || [];
  const tableControls = _.get(data, 'relationControls') || [];
  const tableData = tableControls
    .filter(c => c.type === 29 && c.dataSource === data.dataSource && c.enumDefault === 1)
    .map(i => ({ value: i.controlId, text: i.controlName }));

  const isDelete = layercontrolid && !_.find(tableControls, t => t.controlId === layercontrolid);
  const isUnSupport =
    layercontrolid &&
    !_.find(tableData, t => t.value === layercontrolid) &&
    _.find(tableControls, t => t.controlId === layercontrolid);

  return (
    <Fragment>
      <TableConfig {...props} />

      <SettingItem hidden={direction === '1'}>
        <div className="settingItemTitle">{_l('冻结列')}</div>
        <Dropdown
          border
          value={freezeIds[0] || '0'}
          maxHeight={250}
          data={DISPLAY_FROZEN_LIST}
          onChange={value => {
            onChange(handleAdvancedSettingChange(data, { freezeids: value === '0' ? '' : JSON.stringify([value]) }));
          }}
        />
      </SettingItem>

      {data.type === 29 && _.includes(['5', '6'], showtype) && direction !== '1' && (
        <SettingItem>
          <div className="settingItemTitle">
            {_l('树形表格')}
            {isUnSupport && (
              <Tooltip placement="bottom" title={_l('该关联记录字段不是一对多关系')}>
                <Icon className="Font20 mLeft8 Red" icon="error1" />
              </Tooltip>
            )}
          </div>
          <Dropdown
            border
            className={cx({ error: isUnSupport })}
            cancelAble
            placeholder={_l('选择关联表中的关联本表字段')}
            value={layercontrolid || undefined}
            data={tableData}
            renderTitle={() => {
              if (isDelete) return <span className="Red">{_l('已删除')}</span>;
              return _.get(
                _.find(tableControls, t => t.controlId === layercontrolid),
                'controlName',
              );
            }}
            noData={_l('未添加关联本表字段')}
            onChange={value => {
              if (layercontrolid === value) return;
              onChange(
                handleAdvancedSettingChange(data, {
                  layercontrolid: value || '',
                  ...(value
                    ? { showcount: '1', defaultlayer: '5', ...(openstatistics === '1' ? { openstatistics: '0' } : {}) }
                    : {}),
                }),
              );
            }}
          />
          <div className="mTop10 textTertiary">
            {_l('选择一个一对多关系的本表关联字段，数据将按此字段的父级（单条）、子级（多条）关系构成树形表格')}
          </div>
        </SettingItem>
      )}
      {layercontrolid && <TreeTableLevel {...props} />}
      <SettingItem>
        <div className="settingItemTitle">{_l('其他')}</div>
        <div className="labelWrap">
          <Checkbox
            size="small"
            checked={hidenumber !== '1'}
            text={_l('显示序号')}
            onClick={(checked: boolean) => onChange(handleAdvancedSettingChange(data, { hidenumber: String(+checked) }))}
          />
        </div>
        {querytype !== '1' && (
          <div className="labelWrap">
            <Checkbox
              size="small"
              checked={allowedit === '1'}
              onClick={(checked: boolean) => onChange(handleAdvancedSettingChange(data, { allowedit: String(+!checked) }))}
            >
              <span style={{ marginRight: '4px' }}>{_l('允许行内编辑')}</span>
              <Tooltip placement="bottom" title={_l('无需打开记录详情，在表格行内直接编辑字段')}>
                <Icon icon="help" className="textTertiary Font16" />
              </Tooltip>
            </Checkbox>
          </div>
        )}
        <div className="labelWrap">
          <Checkbox
            size="small"
            checked={alternatecolor === '1'}
            text={_l('显示交替行颜色')}
            onClick={(checked: boolean) => onChange(handleAdvancedSettingChange(data, { alternatecolor: String(+!checked) }))}
          />
        </div>
        {direction !== '1' && <TitleWrapConfig {...props} />}
      </SettingItem>
    </Fragment>
  );
}
