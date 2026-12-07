import { useState } from 'react';
import { InputNumber, Switch } from 'antd';
import cx from 'classnames';
import update from 'immutability-helper';
import styled from 'styled-components';
import { Dialog } from 'ming-ui';
import { OptionChip } from 'src/components/OptionChip';

type ScoredOption = { color?: string | undefined; value?: string | undefined; score?: number | string | null | undefined; isDeleted?: boolean | undefined; [field: string]: any };

const AssignValueContent = styled.div`
  .hint {
    padding: 0 var(--space-5);
  }
  .switchWrap {
    margin: var(--space-3) 0 var(--space-5) var(--space-5);
    .switch {
      margin-right: var(--space-3);
    }
  }
  .content {
    display: flex;
    max-height: 445px;
    padding: 0 var(--space-5);
    box-sizing: border-box;
    ul {
      width: 50%;
      transition: background-color 0.25s;
      &.valueList {
        li {
          border-right: 1px solid var(--color-border-primary);
        }
      }
      &.disabled {
        li {
          background-color: var(--color-background-secondary);
          cursor: not-allowed;
        }
      }
    }
    li {
      display: flex;
      align-items: center;
      line-height: 36px;
      height: 36px;
      padding-left: var(--space-3);
      border-bottom: 1px solid var(--color-border-primary);
      border-left: 1px solid var(--color-border-primary);

      &.title {
        border-top: 1px solid var(--color-border-primary);
      }

    }
    .valueList {
      border-left: none;
      li {
      }
    }
    input {
      border: none;
      box-shadow: none;
      padding-left: 0;
    }
  }
  .ant-input-number {
    border: none;
    box-shadow: none;
    width: 100%;
    .ant-input-number-actions {
      display: none;
    }
  }
`;

export default function AssignValue(props: { options: ScoredOption[]; [prop: string]: any }) {
  // colorful 只决定选项怎么画，不能随 rest 漏给 Dialog
  const { enableScore, onOk, colorful, ...rest } = props;
  const [options, setOptions] = useState(props.options);
  const [checked, setChecked] = useState(enableScore);

  return (
    <Dialog
      {...rest}
      width={640}
      bodyClass="assignValueBody"
      onOk={() => {
        onOk({
          enableScore: checked,
          options,
        });
      }}
      visible
      title={<span className="Bold">{_l('赋分值')}</span>}
    >
      <AssignValueContent>
        <div className="hint textTertiary">
          {_l(
            '启用后，可以为每个选项赋分值。赋值后的选项字段可以公式运算或作为数值字段默认值使用。字段值取所有选择项的分值求和，支持输入正负值。',
          )}
        </div>
        <div className="switchWrap flexCenter">
          <Switch size="small" className="switch" checked={checked} onChange={setChecked} />
          {checked ? _l('启用') : _l('关闭')}
        </div>

        <div className="content">
          <ul>
            <li className="Bold title">{_l('选项')}</li>
            {options.map(
              ({ color, value, isDeleted }, index) =>
                !isDeleted && (
                  <li key={index}>
                    {colorful ? (
                      <OptionChip color={color!} title={value!}>
                        {value}
                      </OptionChip>
                    ) : (
                      <div className="flex overflow_ellipsis">{value}</div>
                    )}
                  </li>
                ),
            )}
          </ul>
          <ul className={cx('valueList', { disabled: !checked })}>
            <li className="Bold title">{_l('分值')}</li>
            {options.map(
              (item, index: number) =>
                !item.isDeleted && (
                  <li key={index}>
                    {checked && (
                      <InputNumber
                        value={item.score!}
                        placeholder={_l('请输入')}
                        disabled={!checked}
                        onChange={value => {
                          setOptions(update(options, { [index]: { score: { $set: value } } }));
                        }}
                      />
                    )}
                  </li>
                ),
            )}
          </ul>
        </div>
      </AssignValueContent>
    </Dialog>
  );
}
