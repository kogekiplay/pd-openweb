import { memo, useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import styled from 'styled-components';
import { BarCode, Qr } from 'ming-ui';
import previewAttachments, { transformQiniuUrl } from 'src/components/previewAttachments/previewAttachments';
import emptyCover from 'src/pages/worksheet/assets/emptyCover.png';
import { FROM } from '../../../core/config';
import { getBarCodeValue } from '../../../core/utils';
import { parseDataSource } from '../../tools/utils';

const QRErrorCorrectLevel: Record<string, number> = {
  '7%': 1,
  '15%': 0,
  '25%': 3,
  '30%': 2,
};

const BarCodeWrap = styled.span`
  display: inline-block;
  ${({ isRecord }) => isRecord && 'border: 1px solid var(--color-border-primary);'}
  ${({ isView }) => (isView ? 'height: 170px;' : '')}

  img {
    ${({ width }) => width && `width: ${width}px;`}
    max-width: 100% !important;
    height: auto !important;
  }
`;

const EmptyTag = styled.div`
  border-radius: var(--radius-pill);
  width: 22px;
  height: 6px;
  background-color: var(--color-border-primary);
  margin: 15px 0;
`;

interface BarcodeProps {
  isCell?: boolean | undefined;
  enumDefault?: number | undefined;
  enumDefault2?: number | undefined;
  dataSource?: string | undefined;
  formData?: Parameters<typeof getBarCodeValue>[0]['data'] | null | undefined;
  advancedSetting?: import('src/utils/controlTypes').FormControl['advancedSetting'];
  recordId?: string | undefined;
  appId?: string | undefined;
  worksheetId?: string | undefined;
  viewIdForPermit?: string | undefined;
  viewId?: string | undefined;
  isView?: boolean | undefined;
  from?: number | undefined;
  className?: string | undefined;
}

const BarCodeWidget = (props: BarcodeProps) => {
  const {
    from,
    formData,
    enumDefault,
    enumDefault2,
    dataSource,
    recordId,
    appId,
    worksheetId,
    viewIdForPermit,
    viewId,
    isView,
    advancedSetting: { width, faultrate } = {},
    className,
  } = props as BarcodeProps & { advancedSetting?: { width?: string; faultrate?: string } };
  const parseWidth = parseFloat(width!);
  const timer = useRef<NodeJS.Timeout | null>(null);
  const imgCodeRef = useRef<HTMLDivElement>(null);
  const [value, setValue] = useState<string | undefined>('');

  const updateValue = (data: Parameters<typeof getBarCodeValue>[0]['data']) => {
    const newVal = getBarCodeValue({
      data,
      control: { enumDefault, enumDefault2, dataSource: parseDataSource(dataSource) },
      codeInfo: { recordId, appId, worksheetId, viewId: viewId || viewIdForPermit } as Parameters<typeof getBarCodeValue>[0]['codeInfo'],
    });

    if (newVal !== value) {
      if (isView) {
        setValue(newVal);
        return;
      }

      timer.current = setTimeout(() => {
        setValue(newVal);
      }, 100);
    }
  };

  const onPreview = (e: import('react').MouseEvent<HTMLElement>) => {
    e.stopPropagation();
    const url = imgCodeRef.current!.childNodes[0] ? (imgCodeRef.current!.childNodes[0] as HTMLImageElement).src : '';
    if (!url) return;
    previewAttachments(transformQiniuUrl(url, { disableDownload: true, ext: 'png', name: 'code.png', theme: 'light' }));
  };

  useEffect(() => {
    updateValue(formData!);

    return () => {
      timer.current && clearTimeout(timer.current);
    };
  }, [formData, enumDefault, enumDefault2]);

  if (!value) {
    return isView ? (
      <div>
        <img src={emptyCover} />
      </div>
    ) : (
      <EmptyTag />
    );
  }

  return (
    <BarCodeWrap
      isRecord={from === FROM.RECORDINFO}
      isView={isView}
      width={parseWidth}
      onClick={onPreview}
      ref={imgCodeRef}
      className={className}
    >
      {enumDefault === 1 ? (
        <BarCode value={value} renderer="img" renderWidth={parseWidth} />
      ) : (
        <Qr
          gap={6}
          content={value}
          width={parseWidth}
          height={parseWidth}
          correctLevel={QRErrorCorrectLevel[faultrate as keyof typeof QRErrorCorrectLevel]}
        />
      )}
    </BarCodeWrap>
  );
};

BarCodeWidget.propTypes = {
  from: PropTypes.number,
  isView: PropTypes.bool,
  recordId: PropTypes.string,
  appId: PropTypes.string,
  worksheetId: PropTypes.string,
  viewId: PropTypes.string,
  viewIdForPermit: PropTypes.string,
  enumDefault: PropTypes.number,
  enumDefault2: PropTypes.number,
  dataSource: PropTypes.string,
  formData: PropTypes.arrayOf(PropTypes.shape({})),
  advancedSetting: PropTypes.object,
  className: PropTypes.string,
};

export default memo(BarCodeWidget);
