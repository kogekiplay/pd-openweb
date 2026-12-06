import React from 'react';
import { Radio } from 'antd';
import { MULTI_SELECT_FILTER_TYPE } from '../util';

interface ShowTypeData {
  key: string;
  txt?: React.ReactNode;
  default?: string | number | undefined;
  types: Array<{ value: string | number; text?: React.ReactNode; txt?: React.ReactNode }>;
}
interface ShowTypeProps {
  data?: ShowTypeData | undefined;
  advancedSetting?: Record<string, unknown> | undefined;
  dataType: number;
  updateViewSet: (patch: Record<string, unknown>) => void;
}

export default function ShowTypeCom(props: ShowTypeProps) {
  const { updateViewSet, data = {} as ShowTypeData, advancedSetting = {}, dataType } = props;
  return (
    <React.Fragment>
      <div className="title">{data.txt}</div>
      <Radio.Group
        onChange={e => {
          //  筛选方式默认等于 多选类型的字段
          if (data.key === 'allowitem' && e.target.value === 1 && MULTI_SELECT_FILTER_TYPE.keys.includes(dataType)) {
            updateViewSet({
              [data.key]: e.target.value,
              filterType: MULTI_SELECT_FILTER_TYPE.default,
            });
          } else {
            updateViewSet({ [data.key]: e.target.value });
          }
        }}
        value={safeParse(advancedSetting[data.key]) || data.default}
      >
        {data.types.map((o, index) => {
          return (
            <Radio
              key={index}
              value={o.value}
              // disabled={data.key === 'direction' && Number(advancedSetting.allowitem) === 1 && o.value === 1} // 平铺类型只支持多选
            >
              {o.text}
              {o.txt && <span className="textSecondary">{o.txt}</span>}
            </Radio>
          );
        })}
      </Radio.Group>
    </React.Fragment>
  );
}
