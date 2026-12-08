import _ from 'lodash';
import { formatFileSize } from 'src/utils/common';

const subTypeNames: Record<number, string> = {
  1: _l('成员'),
  2: _l('外部门户用户'),
  3: _l('工作流'),
  4: _l('API'),
  5: _l('公开表单'),
  6: _l('其他'),
};

export const selectDateList = [
  { dayRange: 5, value: 1, label: _l('昨天') },
  { dayRange: 0, value: 6, label: _l('最近7天') },
  { dayRange: 1, value: 7, label: _l('最近30天') },
  { dayRange: 2, value: 9, label: _l('最近90天') },
  { dayRange: 3, value: 8, label: _l('最近半年') },
  { dayRange: 4, value: 10, label: _l('最近1年') },
];

export const dateDimension = [
  { value: '1d', label: _l('天') },
  { value: '1w', label: _l('周') },
  { value: '1M', label: _l('月') },
];

export const formatter = (v: unknown) => String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
const units = ['B', 'KB', 'MB', 'GB', 'TB'];

type ChartInput = { value?: { subType: number; size: number }[] | 0; subType?: number; date?: string | undefined };
type AttachmentPoint = {
  value: number;
  subType: number;
  date: string | undefined;
  category: string | undefined;
  unit?: string | undefined;
};

export const formatChartData = (type: string, initData: ChartInput[] = [], isFilterByDepartment: boolean) => {
  let data: AttachmentPoint[] = [];

  switch (type) {
    case 'attachment':
      if (_.isEmpty(initData)) {
        initData = [{ value: 0, subType: 1 }];
      }

      _.forEach(initData, item => {
        const temp: AttachmentPoint[] = [];
        _.forEach(isFilterByDepartment ? [1] : [1, 2, 3, 4, 5, 6], v => {
          const currentTypeValue = _.find(item.value || [], s => s.subType === v);

          if (!currentTypeValue) {
            temp.push({ value: 0, subType: v, date: item.date, category: subTypeNames[v] });
          } else {
            temp.push({
              value: currentTypeValue.size,
              subType: v,
              date: item.date,
              category: subTypeNames[v],
            });
          }
        });
        data = data.concat(temp);
      });

      let maxSize = Math.max(...data.map(item => item.value));
      const maxValue = formatFileSize(maxSize, 2);
      const unit = maxValue.slice(maxValue.length - 2);
      const index = _.findIndex(units, v => v === unit);
      data = data.map(v => ({
        ...v,
        value: ((v.value / Math.pow(1024, index)).toFixed(2) as unknown as number) * 1,
        unit,
      }));

      break;
    default:
  }

  return data;
};
