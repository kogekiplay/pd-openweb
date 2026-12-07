import type { CSSProperties } from 'react';
import { useState } from 'react';
import { bool, func, shape, string } from 'prop-types';
import styled from 'styled-components';
import { Icon } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';

const IconBtn = styled.span`
  color: var(--color-text-tertiary);
  display: inline-block;
  width: 28px;
  height: 28px;
  text-align: center;
  font-size: var(--font-2xl);
  line-height: 28px;
  border-radius: var(--radius-sm);
  &:hover {
    background: var(--color-background-hover);
  }
`;

interface Props {
  className?: string | undefined;
  style?: CSSProperties | undefined;
  noLoading?: boolean | undefined;
  exportSheet?: ((onDownload: () => void) => void) | undefined;
}

export default function ExportSheetButton(props: Props) {
  const { className, style, noLoading, exportSheet = () => {} } = props;
  const [loading, setLoading] = useState(false);
  return (
    <Tooltip title={_l('导出Excel')} placement="bottom">
      <span
        className={className}
        style={style}
        onClick={() => {
          if (loading) {
            return;
          }

          if (!noLoading) {
            setLoading(true);
          }

          exportSheet(() => setLoading(false));
        }}
      >
        {loading ? (
          <Icon
            icon="loading_button"
            className="colorPrimary"
            style={{
              fontSize: 16,
              margin: 5,
              display: 'inline-block',
              animation: 'rotate 0.6s infinite linear',
            }}
          />
        ) : (
          <IconBtn className="Hand hoverColorPrimary">
            <Icon icon="worksheet_export" />
          </IconBtn>
        )}
      </span>
    </Tooltip>
  );
}

ExportSheetButton.propTypes = {
  className: string,
  noLoading: bool,
  style: shape({}),
  exportSheet: func,
};
