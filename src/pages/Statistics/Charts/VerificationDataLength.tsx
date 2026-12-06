import React from 'react';
import _ from 'lodash';
import { Overload } from 'statistics/components/ChartStatus';
import { reportTypes } from '../Charts/common';

type Chart = Exclude<React.ElementType, string>;
type ChartData = {
  reportType: number;
  map?: { value?: unknown[] }[];
  contrastMap?: { value?: unknown[] }[];
};

const verificationDataLength = (Component: Chart) => {
  class VerificationDataLength extends React.Component<Record<string, unknown>> {
    get isOverload() {
      const { reportData } = this.props as { reportData: ChartData };
      const { map = [], contrastMap = [] } = reportData;

      if ([reportTypes.BarChart, reportTypes.LineChart, reportTypes.DualAxes].includes(reportData.reportType)) {
        const max = 10000;
        const length = map.length * (_.get(map[0], ['value', 'length']) || 1);
        return length > max;
      }

      if ([reportTypes.LineChart, reportTypes.DualAxes].includes(reportData.reportType)) {
        const max = 10000;
        const length = contrastMap.length * (_.get(contrastMap[0], ['value', 'length']) || 1);
        return length > max;
      }

      if ([reportTypes.RadarChart].includes(reportData.reportType)) {
        const max = 5000;
        const length = map.length * (_.get(map[0], ['value', 'length']) || 1);
        return length > max;
      }

      if ([reportTypes.FunnelChart].includes(reportData.reportType)) {
        const max = 5000;
        const mapLength = map.length * (_.get(map[0], ['value', 'length']) || 1);
        const contrastMapLength = contrastMap.length * (_.get(contrastMap[0], ['value', 'length']) || 1);
        return mapLength > max || contrastMapLength > max;
      }

      if ([reportTypes.PieChart, reportTypes.WordCloudChart].includes(reportData.reportType)) {
        const max = 500;
        const length = _.get(map[0], 'value.length') || 0;
        return length > max;
      }

      return false;
    }
    override render() {
      return this.isOverload ? <Overload /> : <Component {...this.props} />;
    }
  }

  return VerificationDataLength;
};

export default (Component: Chart) => {
  return verificationDataLength(Component);
};
