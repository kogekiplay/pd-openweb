import { useEffect, useState } from 'react';
import { CaretRightOutlined } from '@ant-design/icons';
import _ from 'lodash';
import WidgetConfigRuleItem from '../../../../FormSet/components/columnRules/WidgetConfigRuleItem';
import { supportSettingCollapse } from '../../../util';
import { getAdvanceSetting, handleAdvancedSettingChange, updateConfig } from '../../../util/setting';
import { isSheetDisplay } from 'src/utils/controlCommon';
import { SettingCollapseWrap } from '../../content/styled';
import MobileTableSetting from '../WidgetMobile/MobileTableSetting';
import WidgetStyle from '../WidgetStyle';
import { CardItem, WidgetItem } from './StyleContentItems';


interface StyleContentProps {
  data: import('src/utils/controlTypes').FormControl;
  status?: { saveIndex?: number } | undefined;
  from?: string | undefined;
  allControls?: import('src/utils/controlTypes').FormControl[] | undefined;
  globalSheetInfo?: object;
  ruleList?: unknown[];
  setConfig?: (value: object) => void;
  onChange: (change: Partial<import('src/utils/controlTypes').FormControl>) => void;
}

const getItems = (props: StyleContentProps) => {
  const { data = {}, status = {}, from } = props;
  const defaultItem = [];

  defaultItem.push({
    key: 'default',
    label: _l('字段'),
    children: <WidgetItem {...props} />,
  });

  if (
    _.includes([29, 51], data.type) &&
    (data.enumDefault !== 2 || !_.includes(['5', '6'], data.advancedSetting?.showtype))
  ) {
    defaultItem.push({
      key: 'card',
      label: _l('卡片'),
      children: <CardItem {...props} />,
    });
  }

  if (from !== 'subList') {
    defaultItem.push({
      key: 'rule',
      label: _l('样式规则'),
      children: (
        <WidgetConfigRuleItem
          {..._.pick(props, ['allControls', 'globalSheetInfo', 'data', 'ruleList', 'setConfig'])}
          saveIndex={status.saveIndex}
        />
      ),
    });
  }

  if (supportSettingCollapse(props, 'style')) {
    defaultItem.push({
      key: 'table',
      label: _l('表格'),
      children: <WidgetStyle {...props as import('react').ComponentProps<typeof WidgetStyle>} />,
    });
  }

  if (_.includes([29, 51], data.type) && isSheetDisplay(data)) {
    defaultItem.push({
      key: 'mobileTable',
      label: _l('移动表格配置'),
      children: <MobileTableSetting {...props} />,
    });
  }

  return defaultItem;
};

export default function StyleCardContent(props: StyleContentProps) {
  const { data = {}, onChange } = props;
  const items = getItems(props);
  const totalKeys = items.map(i => i.key);
  const [expandKeys, setExpandKeys] = useState(totalKeys);

  useEffect(() => {
    setExpandKeys(totalKeys);
    const cardTitleStyle = getAdvanceSetting(data, 'cardtitlestyle') || {};
    const cardValueStyle = getAdvanceSetting(data, 'cardvaluestyle') || {};

    // 查询记录--聚合表默认强调值
    if (
      _.get(cardTitleStyle, 'direction') !== '2' &&
      data.type === 51 &&
      _.get(data, 'advancedSetting.querytype') === '1'
    ) {
      onChange(
        handleAdvancedSettingChange(data, {
          cardtitlestyle: JSON.stringify({ ...cardTitleStyle, direction: '2' }),
          cardvaluestyle: JSON.stringify({
            ...cardValueStyle,
            size: '3',
            style: updateConfig({
              config: cardValueStyle.style,
              value: '1',
              index: 0,
            } as { config?: string | undefined }),
          }),
        }),
      );
    }
  }, [data.controlId]);

  return (
    <SettingCollapseWrap
      bordered={false}
      activeKey={expandKeys}
      expandIcon={({ isActive }: { isActive?: boolean }) => <CaretRightOutlined rotate={isActive ? 90 : 0} />}
      items={items}
      onChange={(value: string[]) => setExpandKeys(value)}
    />
  );
}
