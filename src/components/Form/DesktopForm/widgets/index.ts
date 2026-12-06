import type { ComponentType } from 'react';
import retryableFormWidget from '../../retryableFormWidget';
import Check from './Check';
import Email from './Email';
import ID from './ID';
import NumberWidgets from './Number';
import Readonly from './Readonly';
import Textarea from './Textarea';

const Area = retryableFormWidget(() => import('./Area'));
const Attachment = retryableFormWidget(() => import('./Attachment'));
const BarCode = retryableFormWidget(() => import('./BarCode'));
const Cascader = retryableFormWidget(() => import('./Cascader'));
const Checkbox = retryableFormWidget(() => import('./Checkbox'));
const DateWidgets = retryableFormWidget(() => import('./Date'));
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
const RangeWidgets = retryableFormWidget(() => import('./Range'));
const RelateRecord = retryableFormWidget(() => import('./RelateRecord'));
const Relation = retryableFormWidget(() => import('./Relation'));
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
  RADIO: Radio,
  CHECKBOX: Checkbox,
  DROP_DOWN: Dropdown,
  DATE: DateWidgets,
  DATE_RANGE: DateRange,
  AREA: Area,
  READONLY: Readonly,
  EMAIL: Email,
  ID: ID,
  TEL_PHONE: TelPhone,
  MOBILE_PHONE: MobilePhone,
  TEXTAREA: Textarea,
  NUMBER: NumberWidgets,
  CHECK: Check,
  ATTACHMENT: Attachment,
  USER_SELECT: UserSelect,
  DEPARTMENT_SELECT: DepartmentSelect,
  RANGE: RangeWidgets,
  RELATION: Relation,
  RELATE_RECORD: RelateRecord,
  SUBLIST: SubList,
  DATECALC: DateCalc,
  RICH_TEXT: RichText,
  SIGNATURE: Signature,
  LOCATION: Location,
  Cascader: Cascader,
  OCR: OCR,
  SUBTOTAL: Subtotal,
  Embed: Embed,
  Time: Time,
  BarCode: BarCode,
  OrgRole: OrgRole,
  Search: Search,
  RelationSearch: RelationSearch,
  Section: Section,
  SplitLine: SplitLine,
  FormulaFunc: FormulaFunc,
};

export default widgets;
