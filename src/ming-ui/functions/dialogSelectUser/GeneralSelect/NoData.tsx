import Icon from 'ming-ui/components/Icon';
import './css/noData.less';

export interface NoDataProps {
  children: React.ReactNode;
}

const NoData = (props: NoDataProps) => {
  return (
    <div className="GSelect-NoData">
      <Icon icon="person" className="GSelect-iconNoData" />
      <p className="GSelect-noDataText">{props.children}</p>
    </div>
  );
};

export default NoData;
