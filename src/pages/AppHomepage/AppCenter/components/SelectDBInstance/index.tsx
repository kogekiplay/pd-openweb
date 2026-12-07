import { Fragment, useState } from 'react';
import { Select } from 'antd';
import cx from 'classnames';
import styled from 'styled-components';
import { Dialog, Icon } from 'ming-ui';

const DropdownWrap = styled.div`
  padding: var(--space-2) 0;
  max-height: 201px;
  overflow-y: scroll;
  font-size: var(--font-sm);
  color: var(--color-text-title);
  border-radius: var(--radius-sm);
  .item {
    height: 36px;
    line-height: 36px;
    padding: 0 14px;
    &:hover {
      background: var(--color-background-hover);
    }
    &.current {
      background: var(--color-cyan-blue) !important;
    }
  }
  .splitLine {
    margin-left: 14px;
    margin-right: 14px;
    height: 1px;
    background: var(--color-border-secondary);
  }
`;

interface DatabaseOption {
  label: string;
  value: string;
}

interface SelectDBInstanceProps {
  visible?: boolean | undefined;
  options?: DatabaseOption[] | undefined;
  onOk?: Function | undefined;
  onCancel?: (() => void) | undefined;
}

function SelectDBInstance(props: SelectDBInstanceProps) {
  const { visible = false, options = [], onOk = () => {}, onCancel = () => {} } = props;

  const [dbInstance, setDbInstance] = useState({ label: _l('系统默认数据库'), value: '' });
  const [open, setOpen] = useState(false);

  const handleOk = () => {
    if (dbInstance.value === undefined) {
      alert(_l('请选择数据库'), 3);
      return;
    }

    onOk(dbInstance.value);
    onCancel();
  };

  return (
    <Dialog
      title={_l('存储到哪个数据库？')}
      visible={visible}
      width={640}
      overlayClosable={false}
      onOk={handleOk}
      onCancel={onCancel}
    >
      <div className="textTertiary">{_l('选择应用的存储数据库，应用内工作表数据将会保存在所选专属数据库内')}</div>
      <div className="mTop12">{_l('注意：应用创建后，所属数据库不可再修改')}</div>
      <Select
        open={open}
        value={dbInstance.label}
        optionLabelProp="label"
        classNames={{ popup: { root: 'dbInstanceSelect' } }}
        placeholder={_l('请选择应用的存储数据库')}
        className="w100 mdAntSelect mTop28"
        suffixIcon={<Icon icon="arrow-down-border Font14" />}
        notFoundContent={<span className="textTertiary">{_l('无搜索结果')}</span>}
        onOpenChange={visible => setOpen(visible)}
        popupRender={() => {
          return (
            <DropdownWrap>
              {options.map((l, index) => (
                <Fragment key={index}>
                  <div
                    className={cx('item Hand overflow_ellipsis', { current: l.value === dbInstance.value })}
                    onClick={() => {
                      setDbInstance(l);
                      setOpen(false);
                    }}
                    key={`dbInstanceSelect-${l.value}`}
                  >
                    {l.label}
                  </div>
                  {!l.value && <div className="splitLine mTop4 mBottom4"></div>}
                </Fragment>
              ))}
            </DropdownWrap>
          );
        }}
      />
    </Dialog>
  );
}

export default SelectDBInstance;
