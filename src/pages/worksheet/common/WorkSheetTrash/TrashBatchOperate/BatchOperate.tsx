import PropTypes from 'prop-types';
import { Dialog } from 'ming-ui';
import DropMotion from 'worksheet/components/Animations/DropMotion';
import IconText from '../../../components/IconText';
import './BatchOperate.less';

const RESTORE_LIMIT = 1000;

interface TrashBatchOperateProps {
  isAll?: boolean | undefined;
  isCharge?: boolean | undefined;
  selectedLength: number;
  totalLength?: number | undefined;
  onRestore: (limit: number) => void;
  onHardDelete: () => void;
  onCancel: () => void;
  entityName?: string | undefined;
}

export default function BatchOperate(props: TrashBatchOperateProps) {
  const { isAll, isCharge, selectedLength, onRestore, onHardDelete, onCancel, entityName } = props;
  return (
    <DropMotion
      style={{ marginLeft: -24, marginRight: -24, position: 'relative', zIndex: 2 }}
      visible={!!selectedLength}
    >
      <div className="trashBatchOperateCon">
        <span className="selectedStatus Font14">
          {isAll
            ? _l('已选择”全部“所有 %0 条%1', selectedLength, entityName)
            : _l('已选择本页 %0 条%1', selectedLength, entityName)}
        </span>
        <IconText
          className="restore"
          icon="reply"
          text={_l('恢复')}
          onClick={() => {
            if (selectedLength > RESTORE_LIMIT) {
              Dialog.confirm({
                title: (
                  <span style={{ fontWeight: 500, lineHeight: '1.5em' }}>
                    {_l('最大支持批量恢复%0条记录，是否只选中并恢复前%0条数据？', RESTORE_LIMIT)}
                  </span>
                ),
                onOk: () => onRestore(RESTORE_LIMIT),
              });
            } else {
              onRestore(RESTORE_LIMIT);
            }
          }}
        />
        {isCharge && <IconText className="delete" icon="trash" text={_l('彻底删除')} onClick={onHardDelete} />}
        <span className="Right cancelSelect colorPrimary Hand Font14" onClick={onCancel}>
          {_l('取消')}
        </span>
      </div>
    </DropMotion>
  );
}

BatchOperate.propTypes = {
  selectedLength: PropTypes.number,
  onRestore: PropTypes.func,
  onHardDelete: PropTypes.func,
  onCancel: PropTypes.func,
};
