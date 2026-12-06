import { useRef, useState } from 'react';
import { useKey } from 'react-use';
import { get } from 'lodash';
import PropTypes from 'prop-types';
import styled from 'styled-components';
import { Icon, Modal } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import functionWrap from 'ming-ui/components/FunctionWrap';
import RelateRecordTable from 'worksheet/components/RelateRecordTable';

const Con = styled.div`
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  .tableOperate {
    padding: 0 var(--space-6) var(--space-2) !important;
    height: 44px;
  }
`;

const IconBtn = styled.span`
  color: var(--color-text-tertiary);
  cursor: pointer;
  display: inline-block;
  height: 28px;
  font-size: var(--font-2xl);
  line-height: 28px;
  padding: 0 var(--space-1);
  border-radius: var(--radius-sm);
  &:hover {
    background: var(--color-background-hover);
  }
`;

const Header = styled.div`
  height: 50px;
  padding: 0 var(--space-6);
  display: flex;
  align-items: center;
  flex-shrink: 0;
  border-bottom: 1px solid var(--color-border-secondary);
  .main {
    font-size: 17px;
    color: var(--color-text-title);
    font-weight: bold;
    width: 100%;
  }
  .split {
    font-size: var(--font-lg);
    margin: 0 var(--space-2);
    color: var(--color-text-tertiary);
  }
  .sec {
    font-size: 17px;
    color: var(--color-text-secondary);
    max-width: 600px;
    &:hover {
      color: var(--color-text-title);
    }
  }
  .openInNewTab {
    cursor: pointer;
    color: var(--color-text-tertiary);
    font-size: var(--font-md);
    margin-left: 6px;
    line-height: 18px;
    height: 18px;
  }
  .flexCenter {
    display: flex;
    align-items: center;
  }
`;
const Content = styled.div`
  padding: 0 var(--space-6) 80px;
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
`;

type RelateTableProps = React.ComponentProps<typeof RelateRecordTable>;

interface TableProps {
  addRefreshEvents: (name: string, refresh: () => void) => void;
  appId?: RelateTableProps['appId'];
  isCharge?: RelateTableProps['isCharge'];
  worksheetId?: string | undefined;
  recordId?: RelateTableProps['recordId'];
  allowEdit?: RelateTableProps['allowEdit'];
  formdata?: RelateTableProps['formData'];
  control: NonNullable<RelateTableProps['control']> | import('src/utils/controlTypes').FormControl;
  isDraft?: RelateTableProps['isDraft'];
  openFrom?: RelateTableProps['openFrom'];
  onUpdateCount?: RelateTableProps['onCountChange'];
  updateWorksheetControls?: RelateTableProps['updateWorksheetControls'];
}

interface RelateRecordTableDialogProps extends Omit<TableProps, 'addRefreshEvents'> {
  onClose: () => void;
  onClosed?: () => void;
  reloadTable?: () => void;
}

function Table(props: TableProps) {
  const {
    addRefreshEvents,
    appId,
    isCharge,
    worksheetId,
    recordId,
    allowEdit,
    formdata,
    control,
    isDraft,
    openFrom,
    onUpdateCount,
    updateWorksheetControls,
  } = props;
  return (
    <RelateRecordTable
      mode="dialog"
      openFrom={openFrom}
      appId={appId}
      isCharge={isCharge}
      useHeight
      allowEdit={allowEdit}
      isDraft={isDraft}
      control={{ ...control, addRefreshEvents } as NonNullable<RelateTableProps['control']> & {
        addRefreshEvents: TableProps['addRefreshEvents'];
      }}
      recordId={recordId}
      worksheetId={worksheetId!}
      formData={formdata}
      onCountChange={onUpdateCount}
      updateWorksheetControls={updateWorksheetControls}
    />
  );
}

Table.propTypes = {
  allowEdit: PropTypes.bool,
  appId: PropTypes.string,
  control: PropTypes.shape({}),
  formdata: PropTypes.arrayOf(PropTypes.shape({})),
  recordId: PropTypes.string,
  worksheetId: PropTypes.string,
  onUpdateCount: PropTypes.func,
  addRefreshEvents: PropTypes.func,
};

export default function RelateRecordTableDialog(props: RelateRecordTableDialogProps) {
  const {
    appId,
    isCharge,
    openFrom,
    worksheetId,
    recordId,
    control,
    formdata,
    allowEdit,
    isDraft,
    onClose,
    onClosed = () => {},
    reloadTable = () => {},
    onUpdateCount = () => {},
    updateWorksheetControls = () => {},
  } = props;

  // 所有关闭入口统一刷新原表格，再同步统计方式并关闭弹层。
  const handleClose = () => {
    reloadTable();
    onClosed();
    onClose();
  };

  const cache = useRef<Record<string, () => void>>({});
  const [isFullScreen, setIsFullScreen] = useState(openFrom !== 'cell');
  const callFromDialog = openFrom !== 'cell';
  const width = window.innerWidth - 32 * 2 > 1600 ? 1600 : window.innerWidth - 32 * 2;
  useKey('/', e => {
    if (window.isMacOs ? e.metaKey : e.ctrlKey) {
      setIsFullScreen(old => !old);
      e.preventDefault();
      e.stopPropagation();
    }
  });
  useKey('R', e => {
    if (!e.ctrlKey || !e.shiftKey) {
      return;
    }

    e.preventDefault();
    e.stopPropagation();
    if (get(cache, 'current.' + control.controlId)) {
      get(cache, 'current.' + control.controlId)();
    }
  });
  return (
    <Modal
      visible
      keyboard
      type="fixed"
      verticalAlign="bottom"
      width={width}
      closeSize={50}
      closeIcon={<span />}
      bodyStyle={{ padding: 0, position: 'relative' }}
      fullScreen={isFullScreen}
      style={{ transition: 'none' }}
      onCancel={handleClose}
    >
      <Con>
        <Header>
          <div className="main ellipsis">{control.controlName}</div>
          <div className="flex"></div>
          <Tooltip title={_l('刷新')} shortcut={window.isMacOs ? '⌘⇧R' : 'Ctrl+Shift+R'} placement="bottom">
            <IconBtn
              className="mRight10 hoverColorPrimary"
              onClick={() => {
                if (get(cache, 'current.' + control.controlId)) {
                  get(cache, 'current.' + control.controlId)();
                }
              }}
            >
              <Icon icon="task-later" />
            </IconBtn>
          </Tooltip>
          <Tooltip
            title={isFullScreen ? _l('退出') : _l('全屏')}
            shortcut={window.isMacOs ? '⌘/' : 'Ctrl+/'}
            placement="bottom"
          >
            <IconBtn
              className="mRight10 hoverColorPrimary"
              onClick={() => {
                if (callFromDialog) {
                  handleClose();
                } else {
                  setIsFullScreen(!isFullScreen);
                }
              }}
            >
              <Icon icon={isFullScreen ? 'worksheet_narrow' : 'worksheet_enlarge'} />
            </IconBtn>
          </Tooltip>
          {!callFromDialog && (
            <Tooltip title={_l('关闭')} shortcut={'Esc'} placement="bottom">
              <IconBtn className="hoverColorPrimary" onClick={handleClose}>
                <Icon icon="close" />
              </IconBtn>
            </Tooltip>
          )}
        </Header>
        <Content>
          <Table
            {...{
              appId,
              isCharge,
              openFrom,
              worksheetId,
              recordId,
              allowEdit,
              formdata,
              isDraft,
              control,
              onUpdateCount,
              updateWorksheetControls,
            }}
            addRefreshEvents={(name: string, value) => {
              cache.current[name] = value;
            }}
          />
        </Content>
      </Con>
    </Modal>
  );
}

RelateRecordTableDialog.propTypes = {
  worksheetId: PropTypes.string,
  recordId: PropTypes.string,
  allowEdit: PropTypes.bool,
  appId: PropTypes.string,
  control: PropTypes.shape({}),
  formdata: PropTypes.arrayOf(PropTypes.shape({})),
  reloadTable: PropTypes.func,
  onClose: PropTypes.func,
  onUpdateCount: PropTypes.func,
};

export const openRelateRelateRecordTable = (props: Omit<RelateRecordTableDialogProps, 'onClose'> & { onClose?: () => void; [key: string]: unknown }) => functionWrap(RelateRecordTableDialog, props);
