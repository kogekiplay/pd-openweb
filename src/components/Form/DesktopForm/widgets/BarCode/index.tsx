import { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import styled from 'styled-components';
import { BarCode, Qr } from 'ming-ui';
import previewAttachments, { transformQiniuUrl } from 'src/components/previewAttachments/previewAttachments';
import { parseDataSource } from 'src/pages/widgetConfig/util';
import emptyCover from 'src/pages/worksheet/assets/emptyCover.png';
import { FROM } from '../../../core/config';
import { getBarCodeValue } from '../../../core/utils';

const QRErrorCorrectLevel: Record<string, number> = {
  '7%': 1,
  '15%': 0,
  '25%': 3,
  '30%': 2,
};

const BarCodeWrap = styled.span`
  cursor: pointer;
  display: inline-block;
  ${({ isRecord }) => isRecord && 'border: 1px solid var(--color-border-secondary);'}
  ${({ isView }) => (isView ? 'height: 170px;' : '')}
  &:hover {
    ${({ isRecord }) => isRecord && 'box-shadow: var(--shadow-md);'}
  }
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
  background-color: var(--color-border-secondary);
  margin: 15px 0;
`;

interface BarcodeProps {
  isCell?: boolean | undefined;
  enumDefault?: number | undefined;
  enumDefault2?: number | undefined;
  dataSource?: string | undefined;
  formData?: Parameters<typeof getBarCodeValue>[0]['data'] | null | undefined;
  advancedSetting?:
    | import('src/utils/controlTypes').FormControl['advancedSetting']
    | { width?: string | number | undefined; faultrate?: string | undefined };
  recordId?: string | undefined;
  appId?: string | undefined;
  worksheetId?: string | undefined;
  viewIdForPermit?: string | undefined;
  viewId?: string | undefined;
  isView?: boolean | undefined;
  from?: number | undefined;
  className?: string | undefined;
}

export default function BarCodeWidgets(props: BarcodeProps) {
  const {
    isCell,
    enumDefault,
    enumDefault2,
    dataSource,
    formData,
    advancedSetting,
    recordId,
    appId,
    worksheetId,
    viewIdForPermit,
    viewId,
    isView,
    from,
    className,
  } = props;

  const [value, setValue] = useState<string | undefined>('');
  const barIdRef = useRef<NodeJS.Timeout | null>(null);
  const imgCodeRef = useRef<HTMLDivElement>(null);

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

      barIdRef.current = setTimeout(() => {
        setValue(newVal);
      }, 100);
    }
  };

  useEffect(() => {
    updateValue(formData!);

    return () => {
      if (barIdRef.current) {
        clearTimeout(barIdRef.current);
      }
    };
  }, []);

  useEffect(() => {
    updateValue(formData!);
  }, [formData, enumDefault2, enumDefault]);

  const onPreview = (e: import('react').MouseEvent<HTMLElement>) => {
    e.stopPropagation();
    const url = imgCodeRef.current?.childNodes[0] ? (imgCodeRef.current!.childNodes[0] as HTMLImageElement).src : '';
    if (!url) return;
    previewAttachments(transformQiniuUrl(url, { disableDownload: true, ext: 'png', name: 'code.png', theme: 'light' }));
  };

  const { width, faultrate } = (advancedSetting || {}) as { width?: string | number; faultrate?: string };
  const parseWidth = parseFloat(width as string);

  if (!value) {
    return isCell ? (
      <span />
    ) : isView ? (
      <div className="coverWrap emptyCoverWrap">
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
}

BarCodeWidgets.propTypes = {
  isCell: PropTypes.bool,
  enumDefault: PropTypes.number,
  enumDefault2: PropTypes.number,
  dataSource: PropTypes.string,
  formData: PropTypes.arrayOf(PropTypes.shape({})),
  advancedSetting: PropTypes.object,
};
