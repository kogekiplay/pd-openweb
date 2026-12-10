import styled from 'styled-components';
import { Dialog } from 'ming-ui';
import { getOptionChipStyle } from 'src/utils/optionColor';

export const SettingItem = styled.div`
  margin-top: var(--space-5);
  position: relative;
  ${props => (props.hide ? 'display: none;' : '')}
  .ant-input {
    font-size: var(--font-sm);
    color: var(--color-text-title);
    line-height: 26px;
    border-radius: var(--radius-sm);
    background-color: transparent !important;
    &.inputError {
      border-color: var(--color-error);
      box-shadow: none;
    }
  }
  textarea.ant-input {
    line-height: 1.5715;
  }
  .DropdownBottom {
    position: relative;
    .ming.Menu.List {
      top: 100% !important;
      height: fit-content;
    }
  }
  .savedContent {
    display: flex;
    flex-direction: column;
  }
  .checkboxWrap {
    display: flex;
    align-items: center;
  }
  &.withSplitLine {
    border-top: 1px solid var(--color-border-primary);
    padding-top: var(--space-6);
  }
  .ming.Dropdown {
    &.disabled {
      background-color: var(--color-background-secondary);
    }
    .Dropdown--input {
      background-color: transparent !important;
    }
    &.error {
      background-color: var(--color-error-bg);
    }
    &.error.Dropdown--border {
      --ant-select-border-color: var(--color-error);
      border-color: var(--color-error);
    }
  }
  .ming.Radio {
    flex: 1;
    line-height: 24px;
  }
  .ming.RadioGroup.fixedWidth {
    .Radio {
      flex: unset;
      margin-right: 36px;
    }
  }
  .ming.Checkbox {
    display: flex;
    align-items: center;
  }
  .settingItemTitle {
    display: flex;
    align-items: center;
    margin-bottom: var(--space-2);
    font-weight: bold;
    color: var(--color-text-title);
    .icon-help {
      margin-left: 5px;
    }
  }
  .Dropdown {
    /* margin: 16px 0; */
    width: 100%;
  }
  .ming.Menu {
    width: 100%;
  }
  .dropdownWrapper {
    display: block;
  }
  .singleLineRadio {
    label {
      width: 50%;
      margin: 0;
    }
  }
  textarea {
    resize: none;
  }
  .credTypesWrap {
    .ming.Radio {
      margin: var(--space-3) 0 0 0;
      flex-basis: 50%;
    }
  }
  .customTip {
    margin-top: 6px;
    position: relative;
  }
  .emptyText {
    margin: 0 auto;
    line-height: 38px;
    color: var(--color-text-tertiary);
    font-size: var(--font-sm);
    text-align: center;
  }
  .subTitle {
    margin-bottom: 6px;
  }
  .Calendar-column-header {
    flex: 1;
  }
  .attachmentDisplayType {
    width: 310px !important;
    .ming.Item {
      height: auto !important;
      line-height: normal !important;
    }
    .ming.Item .Item-content .Icon {
      line-height: normal !important;
      position: relative;
      left: 0px !important;
    }
  }
`;
export const RelateInfo = styled.div`
  margin-top: var(--space-3);
  i {
    font-size: var(--font-xl);
    color: var(--color-text-secondary);
  }
  .text {
    margin: 0 var(--space-1);
  }
  .name {
    color: var(--color-primary-text);
  }
`;
export const InfoWrap = styled.div`
  border: 1px solid var(--color-border-primary);
  border-radius: var(--radius-sm);
  color: var(--color-text-secondary);
  line-height: 34px;
  padding: 0 var(--space-3);
  background: ${props => props.bgColor || 'var(--color-background-primary)'};
`;

export const EditInfo = styled(InfoWrap)`
  display: flex;
  align-items: center;
  justify-content: space-between;
  cursor: pointer;
  .edit,
  .clearBtn {
    font-size: 15px;
    color: var(--color-text-tertiary);
  }
  .clearBtn {
    visibility: hidden;
  }
  &:hover {
    background-color: var(--color-background-secondary);
    border: 1px solid var(--color-border-primary);
    .clearBtn {
      visibility: visible;
      &:hover {
        color: var(--color-primary-text);
      }
    }
    .edit {
      color: var(--color-primary-text);
    }
  }
  &.borderError {
    border-color: var(--color-error);
    background: var(--color-error-bg);
    color: var(--color-error-text);
  }
  &.disabled {
    cursor: not-allowed;
    background: var(--color-background-secondary) !important;
    height: 36px;
  }
`;

export const DropdownPlaceholder = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  min-height: 36px;
  border: 1px solid var(--color-border-primary);
  margin-top: var(--space-3);
  border-radius: var(--radius-sm);
  padding: 0 5px 0 var(--space-3);
  cursor: pointer;
  &.active,
  &:hover {
    border-color: var(--color-primary);
    &.disabled {
      border-color: var(--color-border-primary);
    }
    &.deleted {
      border-color: var(--color-error);
    }
    .arrowIcon {
      ${props => (props.cancelAble ? 'display: none;' : '')}
    }
    .clearIcon {
      ${props => (props.cancelAble ? 'display: inline-block;' : '')}
    }
  }
  &.disabled {
    background-color: var(--color-background-secondary);
    cursor: not-allowed;
  }
  &.deleted {
    background-color: var(--color-error-bg);
    color: var(--color-error-text);
    border: 1px solid var(--color-error);
    cursor: pointer;
  }
  &.invalid {
    border-color: currentColor !important;
    color: var(--color-error-text);
    background-color: var(--color-error-bg);
    i {
      color: var(--color-error);
    }
  }
  &.placeholder {
    color: var(--color-text-disabled);
  }

  .clearIcon {
    display: none;
  }
`;

export const SelectFieldsWrap = styled.div`
  &.isolate {
    position: absolute;
    width: 100%;
    z-index: 3;
  }
  padding: 6px 0;
  border-radius: var(--radius-sm);
  box-shadow: var(--shadow-lg);
  width: 100%;
  border: 1px solid var(--color-border-primary);
  background-color: var(--color-background-primary);
  .emptyText {
    margin: 0 auto;
    line-height: 38px;
    color: var(--color-text-tertiary);
    font-size: var(--font-sm);
    text-align: center;
  }
  .clearValue {
    line-height: 36px;
    color: var(--color-primary-text);
    padding-left: var(--space-3);
    cursor: pointer;
    &:hover {
      background-color: var(--color-primary-solid);
      color: var(--color-white);
    }
  }
  .search {
    position: relative;
    margin-bottom: var(--space-2);
    i {
      position: absolute;
      top: 11px;
      left: 16px;
      font-size: var(--font-lg);
    }
    input {
      box-sizing: border-box;
      width: 100%;
      height: 36px;
      border: none;
      outline: none;
      padding-left: 40px;
      border-bottom: 1px solid var(--color-border-primary);
      &::placeholder {
        color: var(--color-text-placeholder);
      }
      &:focus-visible {
        border-bottom-color: var(--color-primary);
        box-shadow: 0 1px 0 0 var(--color-primary-focus-outer);
      }
    }
  }
  .fieldsWrap {
    max-height: ${props => (props.limitWidth ? '400px' : '230px')};
    overflow-y: auto;
  }
  .relateSheetList {
    border-top: 1px solid var(--color-border-primary);
    background-color: var(--color-background-primary);
    margin-top: var(--space-2);
    &:first-child {
      border-top: none;
      margin-top: 0px;
    }
    .title {
      padding: var(--space-3) 0 0 var(--space-4);
      font-weight: bold;
      max-width: 220px;
      margin-bottom: var(--space-2);
    }
  }
  .fieldList {
    background-color: var(--color-background-primary);
    overflow: auto;
    li {
      display: flex;
      align-items: center;
      box-sizing: border-box;
      height: 36px;
      ${props => (props.limitWidth ? 'max-width: 320px;' : 'max-width: 100%;')}
      line-height: 36px;
      padding: 0 var(--space-4);
      cursor: pointer;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      &:hover {
        background-color: var(--color-primary-solid);
        color: var(--color-white);
        i {
          color: var(--color-white);
        }
      }
      i {
        font-size: var(--font-lg);
        color: var(--color-text-tertiary);
        margin-right: var(--space-2);
      }
    }
  }
`;

export const CommonDisplay = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  position: relative;
  padding: 0 var(--space-3);
  border: 1px solid var(--color-border-primary);
  height: ${props => props.height || 34}px;
  line-height: 34px;
  color: var(--color-text-tertiary);
  border-radius: var(--radius-sm);
  background-color: var(--color-background-primary);
  overflow: hidden;
  .intro {
    display: flex;
    align-items: center;
  }
  .hint {
    flex: 1;
    overflow: hidden;
    padding-right: 12%;
  }
  .unit {
    max-width: 20%;
    flex-shrink: 0;
    padding-left: var(--space-3);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    &.prefix {
      padding: 0 var(--space-3) 0 0;
    }
  }
  &.select {
    i {
      margin: 0;
    }
  }
  i {
    font-size: var(--font-sm);
    color: var(--color-text-tertiary);
    margin-right: var(--space-1);
  }
`;

export const CircleAdd = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  width: ${props => props.size || 24}px;
  height: ${props => props.size || 24}px;
  border-radius: 50%;
  border: 1px solid var(--color-border-primary);
  margin-top: ${props => (props.displayRow ? '5px' : '12px')};
  i {
    font-size: var(--font-md);
  }
`;

export const OptionsWrap = styled.div`
  display: flex;
  flex-direction: column;
  &.horizontal {
    flex-direction: row;
  }
  flex-wrap: wrap;
  .option {
    display: flex;
    .optionItem {
      display: flex;
      max-width: 100%;
      margin-right: var(--space-4);
      margin-top: var(--space-2);
      ${props => (props.direction === '0' ? `width: ${props.width}px;` : 'width: fit-content;')}
    }
    .ming.Radio {
      margin: 0;
      line-height: 22px;
    }
    .ming.Checkbox {
      flex-shrink: 0;
      line-height: 22px;
    }
  }
`;
export const OptionWrap = styled.div`
  padding: 0 var(--space-3);
  line-height: 24px;
  border-radius: var(--radius-pill);
  ${props =>
    props.direction !== '0' ? 'white-space: normal' : 'white-space: nowrap;overflow: hidden;text-overflow: ellipsis;'};

  &.horizontal {
    ${props => (props.direction === '0' ? `max-width: ${props.width}px;` : '')}
  }
  &.withoutColor {
    background: transparent;
    color: var(--color-text-title);
    padding: 0 var(--space-1);
  }
  /* 【选项色的底和字一起算，不要只给底】原来是「底 = 选项色、字 = 白，
     再靠一个 .light 类在浅色时翻成深字」—— 实测 20 色色板里 7 色不达标。
     现在两个值都由 getOptionChipStyle 出（底 = 选的颜色，字色按对比度挑），
     .light 类随之退役（三个 displayTypes 里已一并去掉）。
     没给 color 时保持原样走主题色实心底 —— 那是"未配色"的占位样子，不是选项色。 */
  ${props => {
    if (!props.color) return 'color: var(--color-white); background-color: var(--color-primary);';
    const chip = getOptionChipStyle(props.color);
    return `color: ${chip.color}; background-color: ${chip.background};`;
  }}
`;

export const EditModelWrap = styled.div`
  ${props => (props.isTab ? 'padding: var(--space-2) var(--space-5);' : '')}
  .desc {
    line-height: 13px;
    &.subList {
      margin-bottom: var(--space-2);
    }
  }
  .operationWrap.isActive {
    visibility: true;
  }
  .operationIconWrap {
    padding: 0 var(--space-1);
    i {
      font-size: var(--font-xl);
    }
  }
  .resizeWidth {
    border-right: 1px solid var(--color-border-primary);
  }
  .tableWrap {
    position: relative;
    z-index: 2;
    overflow: auto;
  }

  th,
  td {
    box-sizing: border-box;
    padding-left: 6px;
    width: 160px;
    max-width: 160px;
    height: 42px;
    font-weight: normal;
    background-color: var(--color-background-primary);
    border: 1px solid var(--color-border-primary);
  }

  th span {
    color: var(--color-error-text);
    vertical-align: middle;
    margin-right: 2px;
  }
  .unSupport {
    font-size: var(--font-xs);
    vertical-align: initial;
  }
  .addControl {
    height: 84px;
    line-height: 84px;
    text-align: center;
    font-size: var(--font-xs);
    border: 1px solid var(--color-border-primary);
    background-color: var(--color-background-primary);
  }
`;
export const EmptySheetPlaceHolder = styled.div`
  height: 84px;
  line-height: 84px;
  text-align: center;
  font-size: var(--font-xs);
  border: 1px solid var(--color-border-primary);
  background-color: var(--color-background-primary);
  color: var(--color-text-tertiary);
`;

export const ControlTag = styled.div`
  line-height: 24px;
  padding: 0 var(--space-3);
  border-radius: var(--radius-pill);
  background: var(--color-primary-transparent);
  color: var(--color-primary-text);
  border: 1px solid var(--color-primary-transparent);
  &.invalid {
    color: var(--color-error-text);
    background: var(--color-error-bg);
    border-color: var(--color-error);
  }
`;

export const IntroMenu = styled.div`
  width: 160px;
  padding: 5px 0;
  background: var(--color-background-primary);
  box-shadow: var(--shadow-lg);
  .menuItem {
    display: flex;
    align-items: center;
    line-height: 36px;
    padding: 0 var(--space-4);
    cursor: pointer;
    &:hover {
      background: var(--color-primary-solid);
      color: var(--color-white);
      i {
        color: var(--color-white);
      }
    }
    i {
      margin-right: 10px;
      color: var(--color-text-secondary);
      font-size: var(--font-lg);
    }
  }
`;

export const WidgetIntroWrap = styled.div`
  flex: 1;
  border-bottom: 1px solid var(--color-border-primary);
  display: flex;
  flex-direction: column;
  .title {
    display: flex;
    align-items: center;
    .switchType {
      padding: 2px 6px;
      background: var(--color-background-primary);
      border-radius: var(--radius-sm);
      cursor: pointer;
      display: flex;
      align-items: center;
      &.disabled {
        cursor: default;
      }
      &:hover:not(.disabled) {
        background: var(--color-background-secondary);
      }
      span {
        margin-left: var(--space-2);
        font-size: var(--font-lg);
        font-weight: 600;
      }
    }
  }
  .iconWrap {
    &:hover {
      color: var(--color-primary);
    }
  }

  .introOptions {
    margin-top: 6px;
    width: 100%;
    display: flex;
    align-items: center;
    .optionIcon {
      flex: 1;
      padding: 10px;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      border-bottom: 3px solid transparent;
      i {
        color: var(--color-text-secondary);
      }
      &:hover {
        i {
          color: var(--color-primary);
        }
      }
      &.active {
        border-bottom-color: var(--color-primary);
        i {
          color: var(--color-primary);
        }
      }
    }
  }
`;

export const DropdownContent = styled.div`
  min-height: 36px;
  overflow: auto;
  background: var(--color-background-card);
  border-radius: var(--radius-sm);
  box-shadow: var(--shadow-lg);
  padding: 6px 0;
  .empty {
    padding: 0 var(--space-4);
    color: var(--color-text-tertiary);
    cursor: pointer;
  }
  .title {
    font-weight: bold;
    padding: 6px var(--space-4) 6px;
  }
  .item {
    display: flex;
    align-items: center;
    line-height: 36px;
    padding: 0 var(--space-4);
    cursor: pointer;
    transition: background-color color 0.25s;
    i {
      margin-right: 6px;
      color: var(--color-text-tertiary);
    }
    .text {
      margin-right: 6px;
    }
    &.disabled {
      cursor: not-allowed;
      color: var(--color-text-disabled);
    }
    &:not(disabled):hover {
      background-color: var(--color-primary-solid);
      color: var(--color-white);
      i {
        color: var(--color-white);
      }
    }
  }
`;

export const DropdownContentWrap = styled(DropdownContent)`
  overflow: hidden;
  .searchWrap {
    display: flex;
    align-items: center;
    width: 100%;
    padding: 0 var(--space-4);
    margin-bottom: 6px;
    border-bottom: 1px solid var(--color-border-secondary);
    input {
      line-height: 36px;
      border: none;
      outline: none;
      padding-left: var(--space-2);
      &:focus-visible {
        border-bottom-color: var(--color-primary);
        box-shadow: 0 1px 0 0 var(--color-primary-focus-outer);
      }
    }
  }
  .emptyText {
    margin: 0 auto;
    line-height: 38px;
    color: var(--color-text-tertiary);
    font-size: var(--font-sm);
    text-align: center;
  }
  .countryContent {
    width: 100%;
    max-height: 260px;
    overflow-x: hidden;
  }
  .item {
    display: flex;
    align-items: center;
    line-height: 36px;
    &:not(disabled):hover {
      background-color: var(--color-background-hover);
      color: var(--color-text-title);
    }
    &.justityBetween {
      justify-content: space-between;
    }
    .countryName {
      margin: 0 6px;
    }
  }
`;

export const DialogFooter = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
`;

export const TitleContentWrap = styled.div`
  position: relative;
  border-radius: var(--radius-sm);
  display: flex;
  flex-direction: ${props => (props.displayRow ? 'row' : 'column')};
  ${props => (props.readOnly ? 'opacity: 0.6;' : '')}
  & > .nameAndStatus {
    display: flex;
    ${props => (props.displayRow ? 'line-height: 18px;' : 'align-items: center;')}
    margin-right: ${props => (props.displayRow ? '1px' : '0px')};
    margin-bottom: ${props => (props.displayRow ? '0px' : '6px')};
    padding-top: ${props => (props.displayRow ? '7px' : '0px')};
    .required {
      position: absolute;
      top: ${props => (props.displayRow ? '8px' : '4px')};
      left: -8px;
      color: var(--color-error-text);
      transition: all 0.25s;
    }
    .titleContent {
      display: flex;
      position: relative;
      margin-right: 10px;
      ${({ displayRow, titleWidth }) => (displayRow && titleWidth ? `width:${titleWidth}px` : '')}
    }
    .iconWrap {
    }
    .typeIcon {
      color: var(--color-text-tertiary);
      font-size: var(--font-lg);
    }
    .controlName {
      margin-left: 6px;
      font-weight: 700;
      text-align: ${props => (props.textAlign === '1' ? 'left' : 'right')};
      font-size: ${props => props.titleSize};
      line-height: ${props => (parseInt(props.titleSize) > 18 ? props.titleSize : '18px')};
      color: ${props => props.titleColor || 'var(--color-text-primary)'} !important;
      ${props => props.titleStyle || ''};
      &.hideTitle {
        color: var(--color-text-tertiary) !important;
      }
      &.isMingo {
        color: var(--color-mingo);
      }
    }
    .isSplitLine {
      font-size: 15px;
      font-weight: bold;
    }
    &.minHeight18 {
      min-height: 18px;
    }
  }

  .tabHeaderTileWrap {
    width: 100%;
    box-size: border-box;
    background: var(--color-background-secondary);
    border-radius: var(--radius-md) var(--radius-md) 0 0;
    & > div {
      &:first-child {
        border-radius: var(--radius-sm) 0 0 0;
      }
    }
    .tabHeaderTitle {
      ${props => props.titleStyle || ''}
      color: ${props => props.titleColor};
    }
  }

  .desc {
    color: var(--color-text-tertiary);
    margin-top: var(--space-2);
    line-height: 13px;
  }
`;

export const RelateDetail = styled.div`
  display: flex;
  align-items: center;
  margin-top: var(--space-3);
  .flexWidth {
    flex: 1;
    max-width: max-content;
    min-width: 0;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .text {
    margin: 0 6px;
  }
  .name {
    flex: 1;
    &.needLink {
      cursor: pointer;
      color: var(--color-primary-text);
    }
  }
`;

export const AnimationWrap = styled.div`
  display: flex;
  padding: 2px;
  background: var(--color-background-disabled);
  border-radius: var(--radius-sm);
  .animaItem {
    height: 32px;
    border-radius: var(--radius-sm);
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    font-weight: bold;
    color: var(--color-text-secondary);
    flex: 1;
    margin-left: 2px;
    &:first-child {
      margin-left: 0;
    }
    &:hover {
      color: var(--color-primary-text);
      i {
        color: var(--color-primary-text);
      }
    }
    i {
      color: var(--color-text-secondary);
    }
    &.active {
      background: var(--color-background-card);
      color: var(--color-primary-text);
      i {
        color: var(--color-primary-text);
      }
    }
    &.disabled {
      color: var(--color-text-disabled) !important;
      cursor: not-allowed;
    }
    &.breakText {
      word-break: break-word;
      text-align: center;
      line-height: 12px;
    }
  }
`;

export const SheetViewWrap = styled.div`
  display: flex;
  border-radius: var(--radius-sm);
  border: 1px solid var(--color-border-primary);
  margin-top: var(--space-2);
  .Dropdown--input {
    border: none !important;
  }
  .ming.Dropdown.disabled {
    background-color: var(--color-background-primary) !important;
  }
  .ming.Dropdown {
    .ming.Menu {
      width: 100%;
    }
  }
  .viewCon {
    padding: 0 var(--space-4);
    background: var(--color-background-secondary);
    line-height: 34px;
    text-align: center;
    color: var(--color-text-secondary);
  }
  .filterEditIcon {
    width: 36px;
    text-align: center;
    cursor: pointer;
    border-left: 1px solid var(--color-border-primary);
    color: var(--color-text-tertiary);
    &:hover {
      background: var(--color-background-secondary);
      color: var(--color-primary);
    }
  }
`;

export const NumberRange = styled.div`
  margin-top: var(--space-2);
  display: flex;
  justify-content: space-between;
  align-items: center;
  span {
    margin: 0 var(--space-2);
    color: var(--color-text-tertiary);
  }
  input {
    width: 100%;
  }
`;

export const BothRelateInfo = styled.div`
  border: 1px solid var(--color-border-primary);
  border-radius: var(--radius-sm);
  padding: 10px var(--space-3);
  background-color: var(--color-background-primary);
  .displayType {
    margin-top: var(--space-2);
  }
  span {
    margin: 0 var(--space-1);
  }
  .sourceName {
    color: var(--color-primary-text);
  }
`;

export const DisplayTabs = styled.div`
  border-bottom: 1px solid var(--color-border-primary);
  display: flex;
  .tabItem {
    padding: 5px var(--space-5);
    border-bottom: 3px solid transparent;
    color: var(--color-text-secondary);
    font-size: var(--font-md);
    font-weight: 600;
    cursor: pointer;
    &.active {
      color: var(--color-primary-text);
      border-bottom-color: var(--color-primary) !important;
    }
    &:hover {
      color: var(--color-primary-text);
    }
  }
`;

export const DisplayMode = styled.div`
  display: flex;
  padding: var(--space-2) 0;
  justify-content: space-between;
  .displayItem {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    margin-right: var(--space-3);
    &:last-child {
      margin-right: 0;
    }
    .text {
      color: var(--color-text-secondary);
    }
    div {
      width: 100%;
      height: 44px;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: var(--radius-sm) var(--radius-sm) var(--radius-sm) var(--radius-sm);
      border: 1px solid var(--color-border-primary);
      i {
        color: var(--color-text-secondary);
      }
    }

    &.active {
      div {
        border: 2px solid var(--color-primary) !important;
      }
      .text,
      i {
        color: var(--color-primary-text) !important;
      }
    }
    &:hover {
      div {
        border-color: var(--color-border-tertiary);
      }
    }
  }
`;

export const EditOptionDialog = styled(Dialog)`
  .editOptionDialog {
    display: flex;
    flex-direction: column;
    padding: 0 0 36px !important;
    min-height: 0;
  }
  .setOption {
    color: var(--color-text-tertiary);
    span:hover {
      color: var(--color-primary-text);
    }
  }
  .optionsWrap {
    flex: 1;
    min-height: 0;
    overflow-x: hidden;
    overflow-y: auto;
    padding: 0 var(--space-6);
    box-sizing: border-box;
  }
  .handleOption {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 58px;
    padding: var(--space-3) 36px;
  }
`;

export const SetConfig = styled.div`
  height: 36px;
  line-height: 34px;
  text-align: center;
  border-radius: var(--radius-sm);
  cursor: pointer;
  border: ${props =>
    props.hasSet ? '1px solid var(--color-border-primary)' : '1px dashed var(--color-border-primary)'};
  i {
    font-size: 15px;
    color: var(--color-success);
    margin-right: 7px;
  }
  &:hover {
    border-color: var(--color-primary);
  }
`;

export const CoverWrap = styled.div`
  width: 308px;
  max-height: 350px;
  overflow-x: hidden;
  background: var(--color-background-primary);
  box-shadow: var(--shadow-lg);
  padding: var(--space-4);
  .coverTitle {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  .coverType {
    display: Inline-block;
    border-radius: var(--radius-sm) 0px 0px var(--radius-sm);
    border: 1px solid var(--color-border-primary);
    padding: 6px 18px;
    color: var(--color-text-secondary);
    &.active {
      color: var(--color-primary-text);
      border-color: var(--color-primary);
    }
    &:last-child {
      border-radius: 0px var(--radius-sm) var(--radius-sm) 0px;
    }
  }
`;

export { Button, DropdownOverlay } from './common';
