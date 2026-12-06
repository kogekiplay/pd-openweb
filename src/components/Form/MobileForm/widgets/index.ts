import type { ComponentType } from 'react';
import retryableFormWidget from '../../retryableFormWidget';
import Check from './Check';
import Email from './Email';
import ID from './ID';
import Number from './Number';
import Readonly from './Readonly';
import Textarea from './Textarea';

const Area = retryableFormWidget(() => import('./Area'));
const Attachment = retryableFormWidget(() => import('./Attachment'));
const BarCode = retryableFormWidget(() => import('./BarCode'));
const Cascader = retryableFormWidget(() => import('./Cascader'));
const CheckBox = retryableFormWidget(() => import('./Checkbox'));
const DateWidget = retryableFormWidget(() => import('./Date'));
const DateCalc = retryableFormWidget(() => import('./DateCalc'));
const DateRange = retryableFormWidget(() => import('./DateRange'));
const DepartmentSelect = retryableFormWidget(() => import('./DepartmentSelect'));
const Dropdown = retryableFormWidget(() => import('./Dropdown'));
const Embed = retryableFormWidget(() => import('./Embed'));
const FormulaFunc = retryableFormWidget(() => import('./FormulaFunc'));
const Location = retryableFormWidget(() => import('./Location'));
const MobilePhone = retryableFormWidget(() => import('./MobilePhone'));
const OCR = retryableFormWidget(() => import('./OCR'));
const OrgRole = retryableFormWidget(() => import('./OrgRole'));
const Radio = retryableFormWidget(() => import('./Radio'));
const Range = retryableFormWidget(() => import('./Range'));
const RelateRecord = retryableFormWidget(() => import('./RelateRecord'));
const RelationSearch = retryableFormWidget(() => import('./RelationSearch'));
const RichText = retryableFormWidget(() => import('./RichText'));
const Search = retryableFormWidget(() => import('./Search'));
const Section = retryableFormWidget(() => import('./Section'));
const Signature = retryableFormWidget(() => import('./Signature'));
const SplitLine = retryableFormWidget(() => import('./SplitLine'));
const SubList = retryableFormWidget(() => import('./SubList'));
const Subtotal = retryableFormWidget(() => import('./Subtotal'));
const TelPhone = retryableFormWidget(() => import('./TelPhone'));
const Time = retryableFormWidget(() => import('./Time'));
const UserSelect = retryableFormWidget(() => import('./UserSelect'));

const widgets: Record<string, ComponentType<any>> = {
  TEXTAREA: Textarea,
  EMAIL: Email,
  MOBILE_PHONE: MobilePhone,
  TEL_PHONE: TelPhone,
  NUMBER: Number,
  READONLY: Readonly,
  DATECALC: DateCalc,
  FormulaFunc: FormulaFunc,
  SUBTOTAL: Subtotal,
  DATE: DateWidget,
  Time: Time,
  DATE_RANGE: DateRange,
  AREA: Area,
  RADIO: Radio,
  DROP_DOWN: Dropdown,
  CHECKBOX: CheckBox,
  USER_SELECT: UserSelect,
  DEPARTMENT_SELECT: DepartmentSelect,
  OrgRole: OrgRole,
  RANGE: Range,
  RICH_TEXT: RichText,
  ID: ID,
  CHECK: Check,
  Embed: Embed,
  SIGNATURE: Signature,
  BarCode: BarCode,
  Section: Section,
  SplitLine: SplitLine,
  LOCATION: Location,
  OCR: OCR,
  ATTACHMENT: Attachment,
  Search: Search,
  Cascader: Cascader,
  RELATE_RECORD: RelateRecord,
  SUBLIST: SubList,
  RelationSearch: RelationSearch,
};

export default widgets;
