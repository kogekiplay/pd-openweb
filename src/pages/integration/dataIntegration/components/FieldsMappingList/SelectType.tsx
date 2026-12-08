import { useEffect, useRef, useState } from 'react';
import { useSetState } from 'react-use';
import { Select } from 'antd';
import Trigger from '@rc-component/trigger';
import _ from 'lodash';
import styled from 'styled-components';
import { Icon, Input } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import { DEFAULT_DATA } from 'src/pages/widgetConfig/config/widget.js';
import { canSetAsTitle, enumWidgetType } from 'src/pages/widgetConfig/util';
import Settings from 'src/pages/widgetConfig/widgetSetting/settings';

const Wrapper = styled.div`
  width: 348px;
  padding: var(--space-5);
  background: var(--color-background-primary);
  box-shadow: var(--shadow-lg);
  border-radius: var(--radius-sm);
  position: relative;

  .selectItem {
    width: 100% !important;
    font-size: var(--font-sm);
    &.ant-select,
    & .ant-select {
      --ant-select-border-size: 1px !important;
      --ant-select-border-color: var(--color-border-tertiary) !important;
      --ant-select-border-radius: var(--radius-sm) !important;
      box-shadow: none !important;
    }
    .ant-select-content {
      min-height: 36px;
      padding: 2px 11px !important;
    }
    &.ant-select-focused {
      &.ant-select,
      & .ant-select {
        --ant-select-border-color: var(--color-primary) !important;
      }
    }
    &.disabled {
      &.ant-select,
      & .ant-select {
        --ant-select-border-size: 0;
      }
    }
  }

  .commonInput {
    width: 80px;
  }
`;

export default function SelectType(props: any) {
  const { options, itemData, updateFieldsMapping, isDestDbType, isExistJoinPk } = props;
  const [visible, setVisible] = useState(false);
  const sourceField = itemData.sourceField || {};
  const destField = itemData.destField || {};
  const [settingComponent, setSettingComponent] = useSetState({ component: null as import('react').ComponentType<any> | null, data: {} });
  const selectRef = useRef<HTMLDivElement>(null);
  const selectOptionListRef = useRef<HTMLDivElement>(null);

  const currentOption = options.filter((item: any) => item.value === destField.dataType)[0] || {};

  useEffect(() => {
    //对应类型的可选配置
    if (destField.mdType) {
      const ENUM_TYPE = enumWidgetType[destField.mdType];
      setSettingComponent({
        component: (Settings as Record<string, import('react').ComponentType<any>>)[ENUM_TYPE]!,
        data: destField.controlSetting,
      });
    }
  }, [destField.mdType]);

  const onWorkSheetTypeChange = (value: any, option: any) => {
    const ENUM_TYPE = enumWidgetType[value];
    const data =
      ENUM_TYPE === 'DATE_TIME'
        ? { type: value, advancedSetting: { showtype: '6' } }
        : { type: value, ..._.omit(DEFAULT_DATA[ENUM_TYPE as keyof typeof DEFAULT_DATA], ['controlName']) };
    setSettingComponent({
      component: (Settings as Record<string, import('react').ComponentType<any>>)[ENUM_TYPE]!,
      data,
    });
    const canSetTitle =
      canSetAsTitle({ type: value }) &&
      //如果存在joinPk，joinPk字段不允许设为标题，否则rowid不允许设为标题
      (isExistJoinPk ? !sourceField.isUniquePk : (sourceField.oid || '').split('_')[1] !== 'rowid');

    updateFieldsMapping &&
      updateFieldsMapping({
        ...itemData,
        destField: {
          ...destField,
          dataType: option.typeName,
          jdbcTypeId: (option as { dataType: number; maxLength: number; defaultScale: number }).dataType,
          mdType: value,
          //对应类型的可选配置
          controlSetting: _.pick(data, ['advancedSetting', 'enumDefault', 'type', 'dot']),
          isTitle: canSetTitle ? destField.isTitle : false,
        },
      });
  };

  const onPopupVisibleChange = (visible: boolean) => {
    setVisible(visible);
    if (!visible) {
      const needSetPrecision = !!currentOption.maxLength && !destField.precision;
      const needSetScale = !!currentOption.maximumScale && !destField.scale;
      const isScaleExceedPrecision =
        !!currentOption.maxLength && !!currentOption.maximumScale && destField.scale > destField.precision;

      if (needSetPrecision || needSetScale || isScaleExceedPrecision) {
        updateFieldsMapping({
          ...itemData,
          destField: {
            ...destField,
            precision: needSetPrecision ? currentOption.maxLength : destField.precision,
            scale: needSetScale ? 0 : isScaleExceedPrecision ? destField.precision : destField.scale,
          },
        });
      }
    }
  };

  return (
    <div className="flexRow alignItemsCenter">
      <Trigger
        action={['click']}
        popupClassName="moreOption"
        getPopupContainer={() => selectRef.current!}
        popupVisible={visible}
        onPopupVisibleChange={onPopupVisibleChange}
        popupAlign={{
          points: ['tr', 'br'],
          offset: [0, 5],
          overflow: { adjustX: true, adjustY: true },
        }}
        popup={
          isDestDbType ? (
            <Wrapper>
              <p className="bold mBottom10">{_l('类型')}</p>
              <div ref={selectOptionListRef}>
                <Select
                  className="selectItem"
                  placeholder={_l('请选择')}
                  notFoundContent={_l('暂无数据')}
                  getPopupContainer={() => selectOptionListRef.current!}
                  value={destField.dataType}
                  options={options}
                  onChange={(value, option) => {
                    updateFieldsMapping &&
                      updateFieldsMapping({
                        ...itemData,
                        destField: {
                          ...destField,
                          dataType: value,
                          jdbcTypeId: (option as { dataType: number; maxLength: number; defaultScale: number }).dataType,
                          precision: (option as { dataType: number; maxLength: number; defaultScale: number }).maxLength,
                          scale: (option as { dataType: number; maxLength: number; defaultScale: number }).defaultScale,
                        },
                      });
                  }}
                />
              </div>

              {!!currentOption.maxLength && (
                <div>
                  <p className="bold mBottom10 mTop24">{_l('长度')}</p>
                  <Input
                    className="commonInput"
                    value={destField.precision || ''}
                    onChange={value => {
                      const validPrecision =
                        parseInt(value) > currentOption.maxLength
                          ? currentOption.maxLength
                          : parseInt(value) < 1
                            ? 1
                            : parseInt(value);

                      updateFieldsMapping({
                        ...itemData,
                        destField: {
                          ...destField,
                          precision: validPrecision,
                        },
                      });
                    }}
                  />
                </div>
              )}

              {!!currentOption.maximumScale && (
                <div>
                  <p className="bold mBottom10 mTop24">{_l('精度')}</p>
                  <Input
                    className="commonInput"
                    value={destField.scale === 0 ? 0 : destField.scale || ''}
                    onChange={value => {
                      const validScale =
                        parseInt(value) > currentOption.maximumScale
                          ? currentOption.maximumScale
                          : parseInt(value) < currentOption.minimumScale
                            ? 0
                            : parseInt(value);
                      updateFieldsMapping({
                        ...itemData,
                        destField: {
                          ...destField,
                          scale: validScale,
                        },
                      });
                    }}
                  />
                </div>
              )}
            </Wrapper>
          ) : (
            <Wrapper>
              <p className="bold mBottom10">{_l('类型')}</p>
              <div ref={selectOptionListRef}>
                <Select
                  className="selectItem"
                  placeholder={_l('请选择')}
                  notFoundContent={_l('暂无数据')}
                  getPopupContainer={() => selectOptionListRef.current!}
                  value={destField.mdType}
                  options={options}
                  onChange={(value, option) => onWorkSheetTypeChange(value, option)}
                />
              </div>

              {destField.mdType && settingComponent.component && (
                <settingComponent.component
                  data={destField.controlSetting}
                  fromExcel={true}
                  onChange={(data: any) => {
                    updateFieldsMapping &&
                      updateFieldsMapping({
                        ...itemData,
                        destField: {
                          ...destField,
                          scale: data.dot || 0,
                          controlSetting: {
                            ...destField.controlSetting,
                            ..._.pick(data, ['advancedSetting', 'enumDefault', 'type', 'dot']),
                          },
                        },
                      });
                  }}
                />
              )}
            </Wrapper>
          )
        }
      >
        <div className="flex minWidth0" ref={selectRef}>
          <Select
            className="selectItem commonWidth"
            open={false}
            placeholder={_l('请选择')}
            notFoundContent={_l('暂无数据')}
            value={isDestDbType ? destField.dataType : destField.mdType}
            options={options}
          />
        </div>
      </Trigger>
      <div className="numberTips">
        {!isDestDbType && destField.mdType === 6 && (
          <Tooltip title={_l('数值最大支持16位数字')} placement="top">
            <Icon icon="info" className="textDisabled mLeft5" />
          </Tooltip>
        )}
      </div>
    </div>
  );
}
