import { memo } from 'react';
import BaseColumnHead from 'worksheet/components/BaseColumnHead';
import { LIGHT_BORDER_PRIMARY, PURE_INK } from 'src/common/theme/palette';
import STYLE_PRINT from '../../core/exportWordPrintTemCssString';

const TableCommon = ({ list = [], dataSource = [], id, tableProps, placeholderMode, resizeWidth }: { list?: ApiPayload; dataSource?: ApiPayload; id?: ApiPayload; tableProps?: ApiPayload; placeholderMode?: ApiPayload; resizeWidth?: ApiPayload }) => {
  return (
    <table className="printRelationTable" {...tableProps}>
      <tr>
        {list.map((item: { dataIndex?: ApiPayload; width?: ApiPayload; controlId?: ApiPayload; className?: ApiPayload; control?: ApiPayload }, index: number) => {
          const borderLeftNone = index === 0 ? { borderLeft: 'none' } : {};
          return item.dataIndex === 'number' ? (
            <td
              key="print-relation-header-td-number"
              style={{
                width: item.width,
                minWidth: item.width,
                ...STYLE_PRINT.relationPrintTable_Tr_Th,
                ...borderLeftNone,
                padding: '5px',
              }}
            >
              {_l('序号')}
            </td>
          ) : (
            <td
              key={`print-relation-header-td-${item.controlId}`}
              style={{ ...STYLE_PRINT.relationPrintTable_Tr_Th, ...borderLeftNone, width: item.width }}
            >
              <BaseColumnHead
                hideMaskIcon
                disableSort={true}
                className={`ant-table-cell ${item.className}`}
                style={{ width: item.width, padding: '5px' }}
                control={item.control}
                columnIndex={index}
                updateSheetColumnWidths={({ controlId, value }: { controlId?: string | undefined; [key: string]: ApiPayload }) => {
                  console.log('controlId', controlId, value);
                  resizeWidth(controlId, value);
                }}
              />
            </td>
          );
        })}
      </tr>
      {dataSource.map((item: { rowid?: ApiPayload }, i: number) => {
        return (
          <tr key={`print-relation-tr-${id}-${item.rowid}`}>
            {list.map((column: ApiPayload, index: number) => {
              const borderLeftNone = index === 0 ? { borderLeft: 'none' } : {};

              return (
                <td
                  style={{
                    width: column.width,
                    ...STYLE_PRINT.relationPrintTable_Tr_Td,
                    ...borderLeftNone,
                    borderBottomColor: index + 1 === column.length ? PURE_INK : LIGHT_BORDER_PRIMARY,
                  }}
                  className="WordBreak"
                  key={`print-relation-tr-${id}-${item.rowid}-${column.controlId}`}
                >
                  {column.render(item[column.dataIndex as keyof typeof item], item, i) || placeholderMode}
                </td>
              );
            })}
          </tr>
        );
      })}
    </table>
  );
};

export default memo(TableCommon);
