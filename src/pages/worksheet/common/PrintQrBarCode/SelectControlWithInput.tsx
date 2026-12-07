import React, { useState } from 'react';
import { useEffect } from 'react';
import { useRef } from 'react';
import cx from 'classnames';
import _ from 'lodash';
import { arrayOf, func, number, shape, string } from 'prop-types';
import styled from 'styled-components';
import { Icon, Dialog, Input } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import { FlexCenter, VerticalMiddle } from 'worksheet/components/Basics';
import ControlSelect from 'worksheet/components/ControlSelect';
import type { FormControl } from 'src/utils/controlTypes';

const Title = styled.div`
  font-size: var(--font-sm);
  color: var(--color-white);
  margin: 14px 0 10px;
  .compressWidth {
    float: right;
    font-size: var(--font-xl);
    color: var(--color-text-tertiary);
    cursor: pointer;
    &.on {
      color: var(--color-primary-text);
    }
  }
`;

const Con = styled.div`
  height: 36px;
  display: flex;
  &.notAllow {
    cursor: not-allowed;
    .dropdownBtn {
      cursor: not-allowed;
    }
  }
`;

const Content = styled(VerticalMiddle)`
  overflow: hidden;
  display: flex;
  flex: 1;
  padding: 0 var(--space-2);
  border: 1px solid var(--color-border-primary);
  border-radius: var(--radius-sm) 0 0 var(--radius-sm);
  input {
    width: 100%;
    border: none;
    padding: 0px;
  }
  i.setName {
    cursor: pointer;
    font-size: var(--font-2xl);
    margin-right: 10px;
    color: var(--color-text-tertiary);
  }
  .hoverShow {
    display: none;
  }
  &.text {
    cursor: text;
  }
  &:hover {
    .hoverShow {
      display: inline-block;
    }
  }
`;

const Tag = styled.div`
  display: inline-flex;
  align-items: center;
  max-width: 100%;
  margin-right: 6px;
  border-radius: var(--radius-pill);
  background: var(--color-primary-bg);
  color: var(--color-link-hover);
  border: 1px solid var(--color-primary-transparent);
  padding: 0 var(--space-2) 0 var(--space-3);
  font-size: var(--font-xs);
  box-sizing: border-box;
  height: 24px;
  line-height: 22px;
  max-width: 100%;
  .controlName {
    max-width: 150px;
  }
  .close {
    color: var(--color-text-tertiary);
    margin-left: var(--space-1);
    cursor: pointer;
  }
`;

const Selected = styled.div`
  flex: 1;
  overflow: hidden;
  .staticValue {
    width: 100%;
  }
`;

const DropdownBtn = styled(FlexCenter)`
  cursor: pointer;
  font-size: 22px;
  color: var(--color-text-disabled);
  width: 36px;
  height: 100%;
  border: 1px solid var(--color-border-primary);
  border-left: none;
  border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
`;

export interface StaticInputProps {
  value: string | number | readonly string[];
  isEditing: boolean | undefined;
  onChange: (value: string) => void;
  onBlur: () => void;
}

function StaticInput(props: StaticInputProps) {
  const { value, isEditing, onChange, onBlur } = props;
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isEditing]);
  return isEditing ? (
    <input
      name="printQrBarCodeSelectControlWithInput"
      autoComplete="off"
      ref={inputRef}
      value={value}
      type="text"
      onChange={e => onChange(e.target.value)}
      onBlur={onBlur}
    />
  ) : (
    <div className="staticValue ellipsis">{value}</div>
  );
}

const EditShowNameCon = styled.div`
  .title {
    font-size: var(--font-2xl);
    font-weight: bold;
    margin-bottom: 10px;
  }
`;

function EditShowName(props: { name: string; onCancel: () => void; onChange: (name: string) => void }) {
  const { name, onCancel, onChange } = props;
  const [value, setValue] = useState(name);
  return (
    <Dialog
      visible
      title={_l('重命名')}
      onCancel={onCancel}
      onOk={() => {
        onChange(value);
        onCancel();
      }}
    >
      <EditShowNameCon>
        <Input className="w100" value={value} onChange={setValue} />
      </EditShowNameCon>
    </Dialog>
  );
}

interface LabelField {
  type: number;
  forceInLine: boolean;
  name?: string;
  value?: string;
}

interface SelectControlProps {
  type?: number | undefined;
  forceInLine?: boolean | undefined;
  name?: string | undefined;
  value?: string | undefined;
  index: number;
  disabled?: boolean | undefined;
  className?: string | undefined;
  style?: React.CSSProperties | undefined;
  controls: FormControl[];
  onChange?: ((field: LabelField) => void) | undefined;
}

export default function SelectControlWithInput(props: SelectControlProps) {
  const {
    index,
    type = 2,
    forceInLine = false,
    name,
    value,
    disabled,
    className,
    style,
    controls,
    onChange = () => {},
  } = props;
  const [textEditing, setTextEditing] = useState<boolean | undefined>();
  const [editNameVisible, setEditNameVisible] = useState(false);
  const sourceControl = type === 1 && (_.find(controls, { controlId: value }) as FormControl | undefined);

  function update(changes = {}) {
    onChange(
      Object.assign(
        {
          type,
          name,
          value,
          forceInLine,
        },
        changes,
      ) as LabelField,
    );
  }

  return (
    <React.Fragment>
      <Title className="flexRow alignItemsCenter">
        <span className="flex"> {_l('字段%0', index + 1)}</span>
        <Tooltip title={_l('强制单行')}>
          <Icon
            icon="compress_width"
            className={cx('compressWidth', { on: forceInLine })}
            onClick={() => {
              update({
                forceInLine: !forceInLine,
              });
            }}
          />
        </Tooltip>
      </Title>
      <ControlSelect
        disabled={disabled}
        controls={controls}
        isAppendToBody
        offset={[0, 2]}
        popupStyle={{ width: 272 }}
        onChange={(newControl: FormControl) => {
          update({
            type: 1,
            value: newControl.controlId,
          });
        }}
      >
        <Con className={className + (disabled ? ' notAllow' : '')} style={style}>
          <Content
            className={type === 2 ? 'text' : ''}
            onClick={(e: React.MouseEvent<HTMLElement>) => {
              if (type === 2) {
                setTextEditing(true);
                e.stopPropagation();
              }
            }}
          >
            <Selected>
              {type === 1 && sourceControl && (
                <Tag>
                  <div className="controlName ellipsis" title={name || sourceControl.controlName}>
                    {name || sourceControl.controlName}
                  </div>
                  <Icon icon="close" className="close" onClick={e => {
                      setTextEditing(true);
                      update({
                        type: 2,
                        value: '',
                      });
                      e.stopPropagation();
                    }} />
                </Tag>
              )}
              {type === 2 && (
                <StaticInput
                  value={value!}
                  isEditing={textEditing}
                  onChange={newValue => {
                    update({
                      type: 2,
                      value: newValue,
                    });
                  }}
                  onBlur={() => setTextEditing(false)}
                />
              )}
            </Selected>
            {!disabled && type === 1 && (
              <Tooltip title={_l('重命名')}>
                <Icon icon="rename_input" className="setName" onClick={e => {
                    e.stopPropagation();
                    setEditNameVisible(true);
                  }} />
              </Tooltip>
            )}
          </Content>
          <Tooltip title={_l('使用动态值')} placement="bottom">
            <DropdownBtn className="dropdownBtn">
              <Icon icon="workflow_other" />
            </DropdownBtn>
          </Tooltip>
        </Con>
      </ControlSelect>
      {editNameVisible && (
        <EditShowName
          name={name || _.get(sourceControl, 'controlName') || ''}
          onCancel={() => setEditNameVisible(false)}
          onChange={newName => {
            update({
              name: newName,
            });
          }}
        />
      )}
    </React.Fragment>
  );
}

SelectControlWithInput.propTypes = {
  className: string,
  style: shape({}),
  type: number,
  value: string,
  controls: arrayOf(shape({})),
  onChange: func,
};
