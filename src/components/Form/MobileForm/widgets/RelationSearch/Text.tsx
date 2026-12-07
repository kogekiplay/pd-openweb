import cx from 'classnames';
import _ from 'lodash';
import styled from 'styled-components';
import { Icon } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import { getTitleTextFromRelateControl } from 'src/utils/control';
import type { RecordRow } from 'src/utils/controlTypes';
import type { FormControl } from 'src/utils/controlTypes';

interface RelationTextProps {
  control: FormControl;
  entityName?: string | undefined;
  allowOpenRecord?: boolean | undefined;
  allowNewRecord?: boolean | undefined;
  records?: RecordRow[] | undefined;
  onAdd?: (() => void) | undefined;
  onOpen: Function;
  disabled?: boolean | undefined;
}

const MobileTextWrap = styled.div`
  display: flex;

  .customFormControlCapsuleBox {
    background: var(--color-background-secondary) !important;
  }

  .mobileRecordTextAdd {
    width: 40px;
    height: 40px;
    background: var(--color-background-primary);
    border: 1px solid var(--color-border-primary);
    border-radius: var(--radius-sm);
    color: var(--color-text-secondary);
    text-align: center;
    line-height: 38px;
    margin-left: 6px;
  }
`;

export default function Texts(props: RelationTextProps) {
  const {
    control,
    entityName,
    allowOpenRecord,
    allowNewRecord,
    records = [],
    onAdd,
    onOpen,
    disabled,
  } = props;

  return (
    <MobileTextWrap>
      {!_.isEmpty(records) && (
        <div
          className={cx('customFormControlBox controlMinHeight customFormControlCapsuleBox', {
            controlDisabled: disabled,
          })}
        >
          {records.map((record, i) => {
            return (
              <span
                key={i}
                className={cx('customFormCapsule', { capsuleLink: allowOpenRecord })}
                onClick={() => {
                  if (!allowOpenRecord) {
                    return;
                  }

                  onOpen(record.rowid);
                }}
              >
                {getTitleTextFromRelateControl(control, record)}
              </span>
            );
          })}
        </div>
      )}
      {!disabled && allowNewRecord && (
        <Tooltip title={entityName ? _l('新建') + entityName : undefined}>
          <div className="mobileRecordTextAdd" onClick={onAdd}>
            <Icon icon="add" />
          </div>
        </Tooltip>
      )}
    </MobileTextWrap>
  );
}
