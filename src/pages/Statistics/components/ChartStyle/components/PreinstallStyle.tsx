import { Checkbox, Select } from 'antd';
import cx from 'classnames';
import _ from 'lodash';
import styled from 'styled-components';
import { Icon } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import { PLATFORM_PRIMARY } from 'src/common/theme/palette';
import { isLightColor } from 'src/pages/customPage/util';
import store from 'src/redux/configureStore';
import { defaultPivotTableStyle } from '../../../enum';

const ColorBlock = styled.div`
  width: 14px;
  height: 14px;
  border-radius: var(--radius-sm);
  margin-right: 5px;
`;

const BUSINESS_PIVOT_COLOR = PLATFORM_PRIMARY;
const COOL_PIVOT_COLOR = '#3E4662';

const styles = [
  {
    value: 1,
    color: 'var(--color-border-primary)',
    name: _l('简单'),
    config: {
      columnTextColor: defaultPivotTableStyle.columnTextColor,
      columnBgColor: defaultPivotTableStyle.columnBgColor,
      lineTextColor: defaultPivotTableStyle.lineTextColor,
      lineBgColor: defaultPivotTableStyle.lineBgColor,
    },
  },
  {
    value: 2,
    color: BUSINESS_PIVOT_COLOR,
    name: _l('商务'),
    config: {
      columnTextColor: defaultPivotTableStyle.lineBgColor,
      columnBgColor: BUSINESS_PIVOT_COLOR,
      lineTextColor: defaultPivotTableStyle.lineBgColor,
      lineBgColor: BUSINESS_PIVOT_COLOR,
    },
  },
  {
    value: 3,
    color: COOL_PIVOT_COLOR,
    name: _l('炫酷'),
    config: {
      columnTextColor: defaultPivotTableStyle.lineBgColor,
      columnBgColor: COOL_PIVOT_COLOR,
      lineTextColor: defaultPivotTableStyle.lineBgColor,
      lineBgColor: COOL_PIVOT_COLOR,
    },
  },
];

const widthModels = [
  {
    value: 1,
    name: _l('自动'),
  },
  {
    value: 2,
    name: _l('固定'),
  },
  {
    value: 3,
    name: _l('百分比'),
  },
];

interface PivotChartStyle {
  pivotTableStyle?: typeof defaultPivotTableStyle | undefined;
  paginationVisible?: boolean | undefined;
  paginationSize?: number | undefined;
  pcWidthModel?: number | undefined;
  mobileWidthModel?: number | undefined;
  pivotTableUnilineShow?: boolean | undefined;
}

const PreinstallStyle = (props: {
  style: PivotChartStyle;
  onChangeStyle: (style: PivotChartStyle, isRequest?: boolean) => void;
  customPageConfig: { pivoTableColor?: boolean | undefined; pivoTableColorIndex?: number | undefined };
}) => {
  const { style, onChangeStyle, customPageConfig } = props;
  const {
    pivotTableStyle = defaultPivotTableStyle,
    paginationVisible,
    paginationSize = 20,
    pcWidthModel = 1,
    mobileWidthModel = 1,
  } = style;
  const iconColor = _.get(store.getState().appPkg, 'iconColor');
  const { pivoTableColor, pivoTableColorIndex = 1 } = customPageConfig;

  const handleChangePivotTableStyle = (
    data: { columnTextColor: string; columnBgColor: string; lineTextColor: string; lineBgColor: string },
    isRequest?: boolean,
  ) => {
    const config: typeof defaultPivotTableStyle & { pivoTableColorIndex?: number } = {
      ...pivotTableStyle,
      ...data,
    };

    if (pivoTableColor) {
      config.pivoTableColorIndex = pivoTableColorIndex + 1;
    }

    onChangeStyle(
      {
        pivotTableStyle: config,
      },
      isRequest,
    );
  };

  return (
    <div className="mBottom16">
      <div className="mBottom10">{_l('预设样式')}</div>
      <div className="chartTypeSelect flexRow valignWrapper">
        <div
          title={_l('主题')}
          className="flex centerAlign pointer textSecondary"
          onClick={() => {
            const isLight = isLightColor(iconColor);
            handleChangePivotTableStyle({
              columnTextColor: isLight ? defaultPivotTableStyle.columnTextColor : defaultPivotTableStyle.lineBgColor,
              columnBgColor: 'themeColor',
              lineTextColor: isLight ? defaultPivotTableStyle.lineTextColor : defaultPivotTableStyle.lineBgColor,
              lineBgColor: 'themeColor',
            });
          }}
        >
          <ColorBlock style={{ backgroundColor: iconColor }}></ColorBlock>
          <span className="ellipsis">{_l('主题')}</span>
        </div>
        {styles.map(item => (
          <div
            key={item.value}
            title={item.name}
            className="flex centerAlign pointer textSecondary"
            onClick={() => {
              handleChangePivotTableStyle(item.config);
            }}
          >
            <ColorBlock style={{ backgroundColor: item.color }}></ColorBlock>
            <span className="ellipsis">{item.name}</span>
          </div>
        ))}
      </div>
      <div className="mBottom10 mTop16 flexRow valignWrapper">
        {_l('列宽模式')}
        <Tooltip
          title={
            <div className="pTop5 pBottom5">
              <div className="mBottom2">{_l('自动')}</div>
              <div>{_l('根据内容长度自动设置列宽')}</div>
              <div className="mBottom2 mTop10">{_l('固定')}</div>
              <div>{_l('列宽按固定宽度，当列数较多时横向滚动查看')}</div>
              <div className="mBottom2 mTop10">{_l('百分比')}</div>
              <div>{_l('列宽按百分比，在所有尺寸下始终完整显示所有列，适合列数较少的情况')}</div>
            </div>
          }
          overlayInnerStyle={{
            width: 300,
          }}
          placement="bottomRight"
          arrowPointAtCenter
        >
          <Icon className="mLeft10 textTertiary Font16 pointer" icon="info" />
        </Tooltip>
      </div>
      <div className="mBottom5">{_l('PC')}</div>
      <div className="chartTypeSelect flexRow valignWrapper">
        {widthModels.map(item => (
          <div
            key={item.value}
            title={item.name}
            className={cx('flex centerAlign pointer textSecondary', { active: pcWidthModel === item.value })}
            onClick={() => {
              onChangeStyle({ pcWidthModel: item.value }, true);
            }}
          >
            <span className="ellipsis">{item.name}</span>
          </div>
        ))}
      </div>
      <div className="mBottom5 mTop10">{_l('移动')}</div>
      <div className="chartTypeSelect flexRow valignWrapper">
        {widthModels.map(item => (
          <div
            key={item.value}
            title={item.name}
            className={cx('flex centerAlign pointer textSecondary', { active: mobileWidthModel === item.value })}
            onClick={() => {
              onChangeStyle({ mobileWidthModel: item.value });
            }}
          >
            <span className="ellipsis">{item.name}</span>
          </div>
        ))}
      </div>
      <div className="flexRow valignWrapper mTop16">
        <Checkbox
          className="mLeft0"
          checked={paginationVisible!}
          onChange={e => {
            onChangeStyle({ paginationVisible: e.target.checked });
          }}
        >
          {_l('显示分页')}
        </Checkbox>
      </div>
      {paginationVisible && (
        <div className="mTop10 flexRow valignWrapper">
          <div className="mRight10">{_l('默认')}</div>
          <Select
            style={{ width: 100 }}
            className="chartSelect"
            value={paginationSize}
            suffixIcon={<Icon icon="expand_more" className="textTertiary Font20" />}
            onChange={value => {
              onChangeStyle({ paginationSize: value });
            }}
          >
            {[20, 25, 30, 50, 100].map(page => (
              <Select.Option className="selectOptionWrapper" key={page} value={page}>
                {page}
              </Select.Option>
            ))}
          </Select>
          <div className="mLeft10">{_l('条/页')}</div>
        </div>
      )}
      <div className="flexRow valignWrapper mTop16">
        <Checkbox
          className="mLeft0"
          checked={style.pivotTableUnilineShow!}
          onChange={e => {
            onChangeStyle({ pivotTableUnilineShow: e.target.checked });
          }}
        >
          {_l('单行显示')}
        </Checkbox>
      </div>
    </div>
  );
};

export default PreinstallStyle;
