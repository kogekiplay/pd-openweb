import type { ReactNode } from 'react';
import { Icon } from 'ming-ui';
import withoutRows from './assets/withoutRows.png';
import './index.less';

export interface WithoutRowsProps {
  text: string;
  onRefresh?: (() => void) | undefined;
  children?: ReactNode | undefined;
}

export const WithoutRows = (props: WithoutRowsProps) => {
  return (
    <div className="withoutRows">
      <div className="withoutRowsContent flexColumn alignItemsCenter justifyContentCenter h100">
        <img className="img mBottom10" src={withoutRows} />
        <div className="text">{props.text}</div>
      </div>
    </div>
  );
};

export interface WithoutSearchRowsProps {
  text: string;
}

export const WithoutSearchRows = (props: WithoutSearchRowsProps) => {
  return (
    <div className="withoutRows flexColumn alignItemsCenter justifyContentCenter">
      <Icon icon="search" />
      <div className="text mTop10">{props.text}</div>
    </div>
  );
};
