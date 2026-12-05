import type { CSSProperties, MouseEventHandler } from 'react';
import type { FormControl } from 'src/utils/controlTypes';
import cx from 'classnames';
import _ from 'lodash';
import { func, number, shape, string } from 'prop-types';
import styled from 'styled-components';
import BarCode from 'src/components/Form/DesktopForm/widgets/BarCode';

const Con = styled.div`
  padding: var(--space-1) 6px !important;
  img {
    height: ${({ imgHeight }) => imgHeight}px !important;
    width: auto !important;
  }
  &:hover {
    padding-right: 34px;
    .OperateIcon {
      display: inline-block;
    }
  }
`;

interface Props {
  className?: string | undefined;
  recordId?: string | undefined;
  appId?: string | undefined;
  worksheetId?: string | undefined;
  viewId?: string | undefined;
  style?: CSSProperties | undefined;
  rowFormData?: FormControl[] | (() => FormControl[]) | null | undefined;
  cell?: FormControl | undefined;
  rowHeight?: number | undefined;
  onClick?: MouseEventHandler<HTMLDivElement> | undefined;
  isSubList?: boolean | undefined;
}

export default function OptionsSteps(props: Props) {
  const { className, recordId = '', style, rowFormData, cell = {}, rowHeight = 34, onClick, isSubList = false } = props;
  return (
    <Con className={cx(className, 'cellControl flexRow')} style={style} imgHeight={rowHeight - 9} onClick={onClick}>
      {!recordId.startsWith('empty') && (
        <BarCode
          isCell
          {...{
            ...cell,
            advancedSetting: { ...cell.advancedSetting, width: 200 },
            ..._.pick(
              props,
              isSubList ? ['recordId', 'appId', 'worksheetId'] : ['recordId', 'appId', 'worksheetId', 'viewId'],
            ),
          }}
          formData={!rowFormData ? null : _.isFunction(rowFormData) ? rowFormData() : rowFormData}
        />
      )}
    </Con>
  );
}

OptionsSteps.propTypes = {
  className: string,
  style: shape({}),
  rowHeight: number,
  cell: shape({}),
  onClick: func,
};
