import React, { Fragment, useEffect, useRef, useState } from 'react';
import { shallowEqual } from 'react-redux';
import { useClickAway } from 'react-use';
import Trigger from '@rc-component/trigger';
import cx from 'classnames';
import _, { isEmpty } from 'lodash';
import PropTypes, { bool, func, shape, string } from 'prop-types';
import styled from 'styled-components';
import { Textarea } from 'ming-ui';
import { WORKSHEETTABLE_FROM_MODULE } from 'worksheet/constants/enum';
import { formatControlToServer } from 'src/components/Form/core/utils';
import { isKeyBoardInputChar } from 'src/utils/common';
import { getSelectedOptions } from 'src/utils/control';
import { getOptionChipStyle } from 'src/utils/optionColor';
import EditableCellCon from '../EditableCellCon';
import CellErrorTips from './comps/CellErrorTip';
import { FROM } from './enum';
import retryableComponent from 'src/utils/retryableComponent';

const Checkbox = retryableComponent(() => import('src/components/Form/DesktopForm/widgets/Checkbox'));
const Dropdown = retryableComponent(() => import('src/components/Form/DesktopForm/widgets/Dropdown'));
const Radio = retryableComponent(() => import('src/components/Form/DesktopForm/widgets/Radio'));

const OtherOptionCon = styled.div`
  background: var(--color-background-primary);
  height: 100%;
  padding: 7px var(--space-2);
  .icon {
    float: right;
    font-size: var(--font-md);
    color: var(--color-text-tertiary);
    line-height: 20px;
  }
`;

const OtherOptionTextInputCon = styled.div`
  width: 280px;
  position: relative;
  background: var(--color-background-primary);
  z-index: 2;
  padding: var(--space-2) var(--space-3);
  box-shadow: var(--shadow-lg);
  border-radius: var(--radius-sm) var(--radius-sm) var(--radius-sm) var(--radius-sm);
  .header {
    margin-bottom: var(--space-2);
    display: flex;
  }
  .usage {
    color: var(--color-text-tertiary);
  }
  .reSelect {
    cursor: pointer;
  }
  textarea {
    padding: 6px var(--space-2) var(--space-6) !important;
    line-height: 1.5em;
  }
  &.error {
    textarea {
      border-color: var(--color-error);
    }
  }
`;

function OtherOptionTextInput(props) {
  const { className, value = '', onChange, handleSave, onSave } = props;
  const textRef = useRef<any>(undefined);
  useEffect(() => {
    try {
      textRef.current.textarea.focus();
      textRef.current.textarea.selectionStart = textRef.current.textarea.selectionEnd =
        textRef.current.textarea.value.length;
    } catch (err) {
      console.log(err);
    }
  }, []);
  return (
    <OtherOptionTextInputCon className={className}>
      <div className="header">
        <span className="usage">{`${value.length}/200`}</span>
        <div className="flex"></div>
        <span className="reSelect colorPrimary hoverColorPrimaryDark" onClick={() => onSave('')}>
          {_l('重新选择')}
        </span>
      </div>
      <Textarea
        ref={textRef}
        value={value}
        minHeight={122}
        maxHeight={122}
        onChange={onChange}
        onKeyDown={e => {
          if (e.key === 'Enter') {
            handleSave();
            e.stopPropagation();
            return;
          }
        }}
      />
    </OtherOptionTextInputCon>
  );
}

OtherOptionTextInput.propTypes = {
  className: string,
  value: string,
  onSave: func,
  onChange: func,
};

function OtherOption(props) {
  const { style, otherRequired, otherValue = '', getPopupContainer, selected = {}, onSave = () => {} } = props;
  const [value, setValue] = useState(otherValue);
  const [error, setError] = useState<boolean | undefined>();
  const conRef = useRef<any>(undefined);

  function handleSave() {
    if (otherRequired && !value.trim()) {
      setError(true);
      alert(_l('请填写补充信息'), 3);
      return;
    }

    onSave(value ? 'other:' + value.trim() : 'other');
  }

  useClickAway(conRef, handleSave);
  return (
    <Trigger
      zIndex={1000}
      getPopupContainer={getPopupContainer}
      popupVisible
      popup={
        <div ref={conRef}>
          <OtherOptionTextInput
            className={cx({ error })}
            value={value}
            onChange={v => {
              if (v) {
                setError(false);
              }

              setValue(v.slice(0, 200));
            }}
            onSave={onSave}
            handleSave={handleSave}
          />
        </div>
      }
      autoDestroy
      popupAlign={{
        points: ['tl', 'bl'],
        overflow: { adjustY: true, adjustX: true },
      }}
    >
      <OtherOptionCon className="cellControlEdittingStatus" style={style}>
        {selected.value}
        <span className="icon icon-arrow-down-border"></span>
      </OtherOptionCon>
    </Trigger>
  );
}

OtherOption.propTypes = {
  style: shape({}),
  otherRequired: bool,
  otherValue: string,
  onSave: func,
  getPopupContainer: func,
};

function getOptionStyle(option, cell) {
  // 同 OptionSteps：配色交给 getOptionChipStyle（浅底 + 同色深字）。
  // 【原来给 wfstatus 的 abort/other 单挑了黑字】那是因为这两个状态的底色浅、
  // 白字读不了 —— 新算法按实际对比度挑档，这类情况本来就会得到深字，不用再特判。
  return (cell.enumDefault2 === 1 && option.color) || cell.controlId === 'wfstatus'
    ? getOptionChipStyle(option.color)
    : {};
}

export default class Options extends React.Component<any, any> {
  declare popupSpecialFilterClassName: string;
  declare isChanging: boolean | undefined;

  static override propTypes = {
    className: PropTypes.string,
    style: PropTypes.shape({}),
    singleLine: PropTypes.bool,
    editable: PropTypes.bool,
    isediting: PropTypes.bool,
    popupContainer: PropTypes.any,
    cell: PropTypes.shape({ value: PropTypes.string }),
    updateCell: PropTypes.func,
    updateEditingStatus: PropTypes.func,
    onClick: PropTypes.func,
  };
  constructor(props) {
    super(props);
    this.state = {
      verticalPlace: 'top',
      value: props.cell.value,
      oldValue: props.cell.value,
    };
    this.popupSpecialFilterClassName = `specialFilter${Math.random()}`.replace(/\./g, '');
  }

  override componentDidUpdate(prevProps) {
    if (!shallowEqual(prevProps, this.props)) {
      if (this.props.cell.value !== prevProps.cell.value && !this.props.isediting) {
        this.setState({
          value: this.props.cell.value,
        });
      } else if (prevProps.isediting && !this.props.isediting && this.state.value !== this.props.cell.value) {
        this.setState({
          value: this.props.cell.value,
        });
      }
    }
  }

  override shouldComponentUpdate(nextProps, nextState) {
    return (
      nextProps.style !== this.props.style ||
      nextProps.isediting !== this.props.isediting ||
      (nextProps.cell.value !== this.props.cell.value && !nextProps.isediting) ||
      nextState.value !== this.state.value ||
      nextProps.className !== this.props.className ||
      nextState.verticalPlace !== this.state.verticalPlace
    );
  }

  get isSubList() {
    return this.props.tableFromModule === WORKSHEETTABLE_FROM_MODULE.SUBLIST;
  }
  get isRelateRecord() {
    return this.props.tableFromModule === WORKSHEETTABLE_FROM_MODULE.RELATE_RECORD;
  }

  get ignoreErrorMessage() {
    return this.props.ignoreErrorMessage || this.state.validateResult?.ignoreErrorMessage;
  }

  con = React.createRef();
  cell = React.createRef();

  handleChange = (value, { forceUpdate, needUpdateCell, noUpdateCell } = {}) => {
    const { cell, updateCell, onValidate } = this.props;
    const isOther =
      (typeof value === 'string' && value.startsWith('other')) || (value && value[0] && value[0].startsWith('other'));
    const isMultiple = cell.type === 10;
    this.isChanging = true;
    if (!forceUpdate) {
      if (value === '0' || value === 0) {
        value = '';
      }

      if (typeof value === 'string') {
        value = [value];
      }

      value = JSON.stringify((value || []).sort().reverse());
    }

    const validateResult = onValidate(value);
    const error = validateResult.errorType;
    this.setState({
      value,
      validateResult,
      ...(error ? {} : { oldValue: value }),
    });
    if (!isMultiple && isOther && !needUpdateCell) {
      return;
    }

    if (!isMultiple && noUpdateCell) {
      return;
    }

    const ignoreErrorMessage = this.props.ignoreErrorMessage || validateResult?.ignoreErrorMessage;

    if (error && !ignoreErrorMessage) {
      return;
    }

    if (isMultiple && this.isSubList) {
      this.setState({
        value,
      });
      return;
    }

    updateCell({
      value: formatControlToServer(Object.assign({}, cell, { value })).value,
    });
    if (ignoreErrorMessage && validateResult?.errorMessage) {
      alert(validateResult?.errorMessage, 3);
      return;
    }

    if (!value || !isMultiple) {
      this.handleExit();
    }
  };

  handleTableKeyDown = e => {
    const { updateEditingStatus } = this.props;

    switch (e.key) {
      case 'Tab':
      case 'Escape':
        this.handleExit();
        break;
      default:
        if (!isKeyBoardInputChar(e.key)) {
          return;
        }

        updateEditingStatus(true);
        break;
    }
  };

  handleExit = () => {
    const { cell, error, updateEditingStatus, updateCell } = this.props;
    const { value } = this.state;
    const isMultiple = cell.type === 10;

    // 子表多选：失焦保留当前选择并写入，即使不满足"限制选中个数"等校验也不清空/回退，
    // 统一延迟到保存时校验，避免选中后失焦数据被清空。
    if (isMultiple && this.isSubList) {
      updateEditingStatus(false);

      if (value !== this.props.cell.value) {
        updateCell({
          value: formatControlToServer(Object.assign({}, cell, { value })).value,
        });
      }

      return;
    }

    if (!isMultiple || !error || this.ignoreErrorMessage) {
      updateEditingStatus(false);
    } else if (error) {
      updateEditingStatus(false);
      this.setState({
        value: this.state.oldValue,
      });
    }
  };

  getShowValue(option, { defaultEmpty = false } = {}) {
    const { value } = this.state;

    if (option.key === 'other') {
      const otherValue = _.find(JSON.parse(value || '[]'), i => i.includes(option.key));

      if (defaultEmpty && otherValue === 'other') {
        return;
      }

      return otherValue === 'other' ? option.value : _.replace(otherValue, 'other:', '') || option.value;
    }

    return option.value;
  }

  override render() {
    const {
      columnStyle = {},
      tableType,
      from,
      className,
      rowIndex,
      style = {},
      error,
      popupContainer,
      singleLine,
      cell,
      editable,
      isediting,
      updateEditingStatus,
      onClick,
      fromEmbed,
      ignoreErrorMessage,
    } = this.props;
    const showAsText = columnStyle.showtype === 1;
    const showAsTextWithBg = columnStyle.showtype === 3;
    const { value, verticalPlace } = this.state;
    const selectedOptions = value ? getSelectedOptions(cell.options, value, cell) : [];
    const isMultiple = cell.type === 10;
    const showAsRadioGroup = columnStyle.showtype === 7 && !isMultiple;
    const showAsCheckboxGroup = columnStyle.showtype === 7 && isMultiple;
    const isOther = selectedOptions[0] && selectedOptions[0].key === 'other';
    let getPopupContainer =
      this.isSubList || this.isRelateRecord
        ? () => $(this.cell.current).parents('.recordInfoForm')[0] || document.body
        : popupContainer;

    if ((this.isSubList && isOther) || fromEmbed) {
      getPopupContainer = () => document.body;
    }

    const showErrorAsPopup =
      (this.isSubList || this.isRelateRecord) && (rowIndex === 0 || _.includes(className, 'lastRow'));
    let editcontent;

    if (!isMultiple && isOther && !error) {
      editcontent = (
        <OtherOption
          style={style}
          otherRequired={_.get(cell, 'advancedSetting.otherrequired') === '1'}
          otherValue={this.getShowValue(selectedOptions[0], { defaultEmpty: true })}
          selected={selectedOptions[0]}
          getPopupContainer={() => document.body}
          onSave={newValue => {
            this.handleChange(newValue, newValue === '' ? { noUpdateCell: true } : { needUpdateCell: true });
          }}
        />
      );
    } else {
      editcontent = (
        <div
          className={cx(
            'cellControlOptionsPopup',
            {
              error: error,
              ignoreErrorMessage,
            },
            verticalPlace,
          )}
          ref={this.con}
          style={style}
        >
          {isMultiple ? (
            <Checkbox
              {...{ ...cell, advancedSetting: { ...cell.advancedSetting, checktype: '1' } }}
              isSubList={this.isSubList}
              isSheet
              isFocus
              dropdownClassName="scrollInTable"
              value={value}
              selectProps={{
                open: true,
                autoFocus: true,
                defaultOpen: true,
                listHeight: 224,
                getPopupContainer,
                onInputKeyDown: e => {
                  if (e.key === 'Escape') {
                    this.handleExit();
                  } else if (e.key === 'Tab') {
                    setTimeout(() => {
                      document.activeElement.blur();
                    }, 100);
                  }
                },
                // 必须叫 onOpenChange：控件自己在 <Select> 上也写了 onOpenChange，这里靠「后展开的覆盖前面的」
                // 顶掉它（上游 antd 4 时两边都叫 onDropdownVisibleChange，就是这个语义）。
                // 写成 onDropdownVisibleChange 时 antd 6 取 onOpenChange || onDropdownVisibleChange，
                // 这个回调会被静默忽略 —— 2026-09-11 的 antd 6 迁移只改了控件那一侧，单元格下拉关掉后就不再退出编辑。
                onOpenChange: visible => {
                  if (!visible && !this.isChanging) {
                    this.handleExit();
                  }

                  this.isChanging = false;
                },
              }}
              optionStyle={{ padding: '5px 6px' }}
              onChange={value => this.handleChange(value, { forceUpdate: true })}
            />
          ) : (
            <Dropdown
              {...cell}
              isSheet
              isSubList={this.isSubList}
              dropdownClassName="scrollInTable"
              value={value}
              selectProps={{
                open: true,
                noPushAdd_: true,
                autoFocus: true,
                defaultOpen: true,
                listHeight: 224,
                getPopupContainer,
                // 同上：要顶掉 Dropdown 控件自己的 onOpenChange
                onOpenChange: visible => {
                  if ((!error || this.isSubList) && !visible && !this.isChanging) {
                    this.handleExit();
                  }

                  this.isChanging = false;
                },
                onInputKeyDown: e => {
                  if (e.key === 'Escape') {
                    this.handleExit();
                  } else if (e.key === 'Tab') {
                    setTimeout(() => {
                      document.activeElement.blur();
                    }, 100);
                  }
                },
                onChange: value => {
                  value = _.isArray(value) ? _.get(_.last(value), 'value') : _.get(value, 'value');
                  this.handleChange(value);
                },
              }}
              optionStyle={{ padding: '5px 6px' }}
            />
          )}
          {error && !showErrorAsPopup && (
            <CellErrorTips
              error={error}
              color={this.ignoreErrorMessage ? 'var(--color-warning)' : undefined}
              pos={rowIndex === 0 ? 'bottom' : 'top'}
            />
          )}
        </div>
      );
    }

    let content;

    if (showAsRadioGroup) {
      content = (
        <Radio
          {...cell}
          disabled={!editable}
          value={value}
          className="cellControlOptionsRadio"
          onChange={value => {
            this.handleChange(safeParse(value));
          }}
          onConClick={e => {
            e.stopPropagation();
          }}
        />
      );
    } else if (showAsCheckboxGroup) {
      content = (
        <Checkbox
          className="cellControlOptionsCheckbox"
          {...cell}
          isSheet
          disabled={!editable}
          advancedSetting={{ ...cell.advancedSetting, checktype: '2' }}
          value={value}
          onChange={value => {
            this.handleChange(safeParse(value));
          }}
          onConClick={e => {
            e.stopPropagation();
          }}
        />
      );
    } else {
      content = (
        <Fragment>
          {!!value && !isEmpty(selectedOptions) && (
            <div className={cx('cellOptions cellControl', { singleLine })}>
              {selectedOptions.map((option, index) => {
                const label = this.getShowValue(option);

                if (showAsText || showAsTextWithBg) {
                  return <div key={index}>{label}</div>;
                }

                return (
                  <span
                    className="cellOption ellipsis"
                    key={index}
                    style={Object.assign({}, { ...getOptionStyle(option, cell) })}
                    title={cell.inView ? label : undefined}
                  >
                    {label}
                  </span>
                );
              })}
            </div>
          )}
          {tableType === 'classic' && !isediting && (!value || value === '[]') && cell.hint && (
            <span className="guideText textDisabled hide mTop2">{cell.hint}</span>
          )}
        </Fragment>
      );
    }

    return (
      <React.Fragment>
        <EditableCellCon
          hideOutline
          conRef={this.cell}
          onClick={onClick}
          className={cx(className, {
            canedit: editable && !(showAsCheckboxGroup || showAsRadioGroup),
            showAsText: showAsText || showAsTextWithBg,
            showAsTextWithBg,
          })}
          style={Object.assign(
            {},
            style,
            from !== FROM.CARD ? { padding: '5px 6px' } : {},
            showAsText || showAsTextWithBg
              ? {
                  height: style.height + 'px',
                  lineHeight: style.height + 'px',
                }
              : {},
            showAsTextWithBg && selectedOptions[0] ? getOptionStyle(selectedOptions[0], cell) : {},
          )}
          iconName={'arrow-down-border'}
          isediting={isediting}
          onIconClick={() => updateEditingStatus(true)}
        >
          {content}
        </EditableCellCon>
        {showErrorAsPopup && isediting && (
          <Trigger
            getPopupContainer={getPopupContainer}
            popupVisible={!!error}
            zIndex={1050}
            popup={
              <CellErrorTips
                color={this.ignoreErrorMessage ? 'var(--color-warning)' : undefined}
                error={error}
                pos={rowIndex === 0 ? 'bottom' : 'top'}
              />
            }
            autoDestroy
            popupAlign={{
              points: ['tl', 'bl'],
              offset: [0, rowIndex === 0 ? 0 : -1 * style.height],
              overflow: { adjustX: true },
            }}
          >
            {editcontent}
          </Trigger>
        )}
        {!showErrorAsPopup && isediting && editcontent}
      </React.Fragment>
    );
  }
}
