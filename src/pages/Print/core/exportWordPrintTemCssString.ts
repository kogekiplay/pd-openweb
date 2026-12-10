import type { CSSProperties } from 'react';
import { INK_LIGHT_HEX, LIGHT_BORDER_PRIMARY, LIGHT_GRAY_BD, PURE_PAPER } from 'src/common/theme/palette';

/** 固定打印样式组按 React CSSProperties 检查，并保留具体属性与 CSS 字面量类型。 */
export type PrintStyleKey =
  | 'tag'
  | 'p'
  | 'img'
  | 'TxtLeft'
  | 'flexRow'
  | 'clear'
  | 'Font15'
  | 'mBottom10'
  | 'table'
  | 'companyName'
  | 'titleContent'
  | 'reqTitle'
  | 'createBy_h6'
  | 'sysBox_span'
  | 'sysBox1_span'
  | 'sysBox2_span'
  | 'sysBox3_span'
  | 'sysBox_span_common'
  | 'listControls'
  | 'controlDiv'
  | 'splitLine_title'
  | 'controlDiv_span'
  | 'controlDiv_span_value'
  | 'controlDiv_span_title'
  | 'relationsTitle'
  | 'pRelations'
  | 'relations_Ul_Li'
  | 'relations_Ul_Li_Current'
  | 'relationsList_listCon_h5'
  | 'relationsListLi_title'
  | 'relationsListLi_value'
  | 'worksTable_workPersons_th'
  | 'worksTable_workPersons_td'
  | 'worksTable_workPersons_infoSignature'
  | 'signatureContentWrapper'
  | 'relationPrintTable'
  | 'relationPrintTable_Tr_Td'
  | 'relationPrintTable_Tr_Th'
  | 'fromName'
  | 'sysField';

/** 有限键 mapped 形状：每个样式组都必须是合法的 React CSSProperties。 */
type PrintStyleSheet = { [K in PrintStyleKey]: CSSProperties };

const WORD_BORDER = `0.1px solid ${LIGHT_BORDER_PRIMARY}`;
const WORD_INK = INK_LIGHT_HEX;
const WORD_MUTED = LIGHT_GRAY_BD;
const WORD_WHITE = PURE_PAPER;

export default {
  tag: {
    fontSize: 13,
    fontFamily:
      'Helvetica Neue, Helvetica, Arial, PingFang SC, Hiragino Sans GB, Microsoft YaHei, WenQuanYi Micro Hei, sans-serif',
    color: WORD_INK,
    lineHeight: 1.5,
  },
  p: {
    fontFamily:
      'Helvetica Neue, Helvetica, Arial, PingFang SC, Hiragino Sans GB, Microsoft YaHei, WenQuanYi Micro Hei, sans-serif',
    color: WORD_INK,
    lineHeight: 1.5,
  },
  img: {
    border: 'none',
  },
  TxtLeft: {
    textAlign: 'left',
  },
  flexRow: {
    display: 'flex',
    minWidth: 0,
  },

  clear: { clear: 'both', visibility: 'hidden', borderTop: 0, marginTop: -1 },

  Font15: { fontSize: 15 },

  mBottom10: {
    marginBottom: 10,
  },

  table: {
    border: 'none',
    borderCollapse: 'collapse',
    listStyle: 'none',
    width: '100%',
    margin: '0',
    padding: '0',
  },
  companyName: {
    textAlign: 'center',
    fontSize: '13px',
    fontWeight: 'normal',
    color: WORD_INK,
  },
  titleContent: {
    display: 'flex',
    verticalAlign: 'middle',
    height: 80,
    marginBottom: 25,
  },
  reqTitle: {
    fontSize: 22,
    width: '100%',
    maxWidth: '100%',
    verticalAlign: 'middle',
    textAlign: 'center',
    fontWeight: 'bold',
    margin: 'var(--space-2) 0',
    boxSizing: 'border-box',
    padding: '0 var(--space-4)',
    lineHeight: '32px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 64,
    whiteSpace: 'break-spaces',
  },
  createBy_h6: {
    fontWeight: 'bold',
    margin: 0,
  },
  sysBox_span: {
    display: 'inline-block',
    width: '50%',
    verticalAlign: 'top',
  },
  sysBox1_span: {
    display: 'block',
  },
  sysBox2_span: {
    display: 'inline-block',
    width: '50%',
  },
  sysBox3_span: {
    display: 'inline-block',
    width: '33.33%',
    textAlign: 'center',
  },
  sysBox_span_common: {
    marginBottom: 10,
  },
  listControls: {
    marginTop: 18,
    overflow: 'hidden',
    width: '100%',
  },
  controlDiv: {
    width: '100%',
    boxSizing: 'border-box',
    overflowX: 'hidden',
  },
  splitLine_title: {
    paddingTop: 24,
    fontSize: 15,
    fontWeight: 'bold',
    paddingLeft: 0,
  },
  controlDiv_span: {
    padding: '5px 0',
    lineHeight: 1.5,
    verticalAlign: 'top',
  },
  controlDiv_span_value: {
    paddingLeft: 10,
    paddingRight: 10,
    boxSizing: 'border-box',
    whiteSpace: 'pre-wrap',
  },
  controlDiv_span_title: {
    paddingLeft: 5,
    // width: 78,
    boxSizing: 'border-box',
    verticalAlign: 'top',
  },
  relationsTitle: {
    marginTop: 24,
    borderBottom: WORD_BORDER,
    paddingBottom: 10,
    lineHeight: '24px',
    fontWeight: 'bold',
  },
  pRelations: {
    borderBottom: 'none',
    marginBottom: 0,
  },
  relations_Ul_Li: {
    border: `0.1px solid ${WORD_MUTED}`,
    height: 24,
    padding: '0 14px',
    lineHeight: '24px',
    display: 'inline-block',
    color: WORD_MUTED,
    cursor: 'pointer',
    fontWeight: 'normal',
    marginLeft: -1,
    zIndex: 0,
    position: 'relative',
  },
  relations_Ul_Li_Current: {
    border: '0.1px solid var(--color-primary)',
    color: 'var(--color-primary)',
    zIndex: 1,
  },
  relationsList_listCon_h5: {
    paddingTop: 5,
    paddingLeft: 5,
    fontWeight: 'normal',
    color: WORD_INK,
  },
  relationsListLi_title: {
    paddingLeft: 5,
    display: 'inline-block',
    width: 78,
    boxSizing: 'border-box',
    verticalAlign: 'top',
  },
  relationsListLi_value: {
    display: 'inline-block',
    paddingLeft: 10,
    paddingRight: 10,
    boxSizing: 'border-box',
    width: 650,
    whiteSpace: 'pre-wrap',
  },
  worksTable_workPersons_th: {
    height: 26,
    borderLeft: WORD_BORDER,
    borderBottom: WORD_BORDER,
    borderTop: WORD_BORDER,
    borderRight: 0,
    padding: 5,
    fontWeight: 'normal',
  },
  worksTable_workPersons_td: {
    borderLeft: WORD_BORDER,
    borderBottom: WORD_BORDER,
    borderRight: 0,
    borderTop: 0,
    height: 26,
    padding: 5,
    boxSizing: 'border-box',
  },
  worksTable_workPersons_infoSignature: {
    height: 45,
    backgroundColor: WORD_WHITE,
    backgroundRepeat: 'no-repeat',
    backgroundSize: 'contain',
    backgroundPosition: 'center',
  },
  signatureContentWrapper: {
    justifyContent: 'flex-end',
    flexWrap: 'wrap',
    width: 700,
    marginLeft: 'auto',
  },
  relationPrintTable: {
    tableLayout: 'auto',
    borderTop: WORD_BORDER,
    borderBottom: 'none',
    borderLeft: 'none',
    borderRadius: 0,
    borderRight: 'none',
    borderCollapse: 'separate',
    borderSpacing: 0,
    width: '100%',
    fontSize: '12px',
    fontFeatureSettings: 'tnum',
    background: WORD_WHITE,
    boxSizing: 'border-box',
    color: WORD_INK,
    fontVariant: 'tabular-nums',
    lineHeight: 1.5715,
    listStyle: 'none',
    margin: 0,
    padding: 0,
    position: 'relative',
    marginBottom: '24px',
  },
  relationPrintTable_Tr_Td: {
    padding: '5px',
    borderLeft: WORD_BORDER,
    borderBottom: WORD_BORDER,
    borderRight: 'none',
    borderTop: 'none',
    color: WORD_INK,
    fontWeight: 400,
    whiteSpace: 'pre-wrap',
  },
  relationPrintTable_Tr_Th: {
    padding: '0',
    borderLeft: WORD_BORDER,
    borderBottom: WORD_BORDER,
    borderRight: 'none',
    borderTop: 'none',
    color: WORD_INK,
    fontWeight: 400,
    whiteSpace: 'pre-wrap',
    background: 'var(--color-background-secondary)',
  },
  fromName: {
    fontSize: 24,
    color: WORD_INK,
    fontWeight: 'bold',
    margin: '10px 0 0 0',
  },
  sysField: {
    margin: 'var(--space-4) 0 0 0',
    padding: 0,
    lineHeight: 1.5,
  },
} satisfies PrintStyleSheet;
