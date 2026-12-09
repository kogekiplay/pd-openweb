import React, { Component } from 'react';
import cx from 'classnames';
import _, { isFunction } from 'lodash';
import PropTypes from 'prop-types';
import { LoadDiv, Modal } from 'ming-ui';
import autoSize from 'ming-ui/components/AutoSize';
import worksheetAjax from 'src/api/worksheet';
import { TextAbsoluteCenter } from 'worksheet/components/StyledComps';
import { emitter } from 'src/utils/common';
import retryableComponent from 'src/utils/retryableComponent';
import { RECORD_INFO_FROM } from '../../constants/enum';
import type RecordInfo from './RecordInfo';

type RecordBodyProps = React.ComponentProps<typeof RecordInfo> & {
  recordRef: React.RefObject<RecordInfo | { readonly table: RecordInfo | null } | null>;
};

const RecordBody = retryableComponent<RecordBodyProps>(
  async () => {
    const { default: RecordInfo } = await import('./RecordInfo');
    const AutoSizeRecordInfo = autoSize(RecordInfo);
    return {
      default: function LoadedRecordInfo({ recordRef, ...props }: RecordBodyProps) {
        const assignRecord = React.useCallback((instance: RecordBodyProps['recordRef']['current']) => {
          recordRef.current = instance;
        }, [recordRef]);
        return props.notDialog ? (
          <AutoSizeRecordInfo {...props} ref={assignRecord} />
        ) : (
          <RecordInfo {...props} ref={assignRecord} />
        );
      },
    };
  },
  { placeholder: () => <LoadDiv className="mTop32" /> },
);

export default class RecordInfoWrapper extends Component<any, any> {
  declare didMountTimestamp: number;

  static override propTypes = {
    from: PropTypes.number,
    notDialog: PropTypes.bool,
    visible: PropTypes.bool,
    sheetSwitchPermit: PropTypes.arrayOf(PropTypes.shape({})),
    instanceId: PropTypes.string,
    workId: PropTypes.string,
    hideRecordInfo: PropTypes.func,
    onError: PropTypes.func,
    allowEdit: PropTypes.bool,
    allowEmptySubmit: PropTypes.bool,
    allowAiAction: PropTypes.bool,
  };

  static defaultProps = {
    hideRecordInfo: () => {},
  };

  constructor(props) {
    super(props);
    this.didMountTimestamp = Date.now();
    this.state = {
      loading: props.from === RECORD_INFO_FROM.WORKFLOW || _.isEmpty(props.sheetSwitchPermit),
    };
  }

  override componentDidMount() {
    if (this.state.loading) {
      this.init();
    }
  }

  recordinfo: RecordBodyProps['recordRef'] = React.createRef();

  async init() {
    const { instanceId, workId } = this.props;
    let { worksheetId, recordId, sheetSwitchPermit, viewId = '' } = this.props;

    if (this.props.from === RECORD_INFO_FROM.WORKFLOW && (!worksheetId || !recordId)) {
      // 获取记录信息
      try {
        const res = await worksheetAjax.getWorkItem({
          instanceId,
          workId,
        });

        if (res.worksheetId && res.rowId) {
          worksheetId = res.worksheetId;
          recordId = res.rowId;
          viewId = res.viewId;
        } else {
          throw new Error();
        }
      } catch (err) {
        this.setState({
          error: true,
          errorMsg: _.get(err, 'errorMessage') || _l('流程已关闭或删除'),
        });
        return;
      }
    }

    if ((!sheetSwitchPermit || _.isEmpty(sheetSwitchPermit)) && worksheetId && md.global.Account.accountId) {
      // 获取权限
      try {
        sheetSwitchPermit = await worksheetAjax.getSwitchPermit({ worksheetId });
      } catch (err) {
        console.log(err);
        sheetSwitchPermit = [];
      }
    }

    this.setState({
      loading: false,
      worksheetId,
      recordId,
      viewId,
      sheetSwitchPermit,
    });
  }

  handleCancel = (e?: React.MouseEvent<HTMLElement>) => {
    e?.stopPropagation?.();
    const fromMask =
      e?.type === 'click' && e.target === e.currentTarget && e.currentTarget?.matches('.ant-modal-wrap');
    if (fromMask && typeof window !== 'undefined' && window.getSelection?.()?.toString().trim()) return;

    const { hideRecordInfo } = this.props;

    const current = this.recordinfo.current;
    const record = current && 'table' in current ? current.table : current;
    if (record) {
      record.handleCancel();
    } else {
      hideRecordInfo();
    }
  };

  override render() {
    const { notDialog, width, visible, from, instanceId, workId, allowAiAction = true } = this.props;
    const { loading, error, errorMsg, worksheetId, recordId, viewId, modalRightComp } = this.state;
    const extendsProps: {
      worksheetId?: string;
      recordId?: string;
      instanceId?: string;
      workId?: string;
      viewId?: string;
    } = {};
    let dialogWidth = width || (window.innerWidth - 32 * 2 > 1600 ? 1600 : window.innerWidth - 32 * 2);

    if (from === RECORD_INFO_FROM.WORKFLOW) {
      extendsProps.worksheetId = worksheetId;
      extendsProps.recordId = recordId;
      extendsProps.instanceId = instanceId;
      extendsProps.workId = workId;
      extendsProps.viewId = viewId;
    }

    const dialogProps = {
      className: cx('workSheetRecordInfo withSaveShortcut', `createTimestamp-${this.didMountTimestamp}`),
      dislocate: true,
      footer: null,
      onCancel: this.handleCancel,
      maskClosable: !modalRightComp,
      type: 'fixed',
      width: dialogWidth,
      visible,
      needRenderRight: true,
      ...(modalRightComp
        ? {
            renderModalRightComp: () => {
              return (
                <div
                  className="t-flex t-items-center flex-shrink-0"
                  style={{ borderLeft: '1px solid var(--color-border-primary)' }}
                >
                  {modalRightComp}
                </div>
              );
            },
            fullScreen: true,
            closable: false,
          }
        : {}),
    };

    if (dialogProps.fullScreen) {
      dialogWidth = window.innerWidth;
      dialogProps.width = dialogWidth;
    }

    if (dialogProps.renderModalRightComp) {
      dialogWidth = dialogWidth - 420;
      dialogProps.width = dialogWidth;
    }

    let content;
    let sheetSwitchPermit = this.props.sheetSwitchPermit || this.state.sheetSwitchPermit;

    if (!notDialog && !visible) {
      content = null;
    } else if (error) {
      content = <TextAbsoluteCenter className="error textTertiary">{errorMsg}</TextAbsoluteCenter>;
    } else {
      content = loading ? (
        <LoadDiv className="mTop32" />
      ) : (
        <RecordBody
          recordRef={this.recordinfo}
          notDialog={notDialog}
          didMountTimestamp={this.didMountTimestamp}
          {...{
            ...this.props,
            ...extendsProps,
            sheetSwitchPermit,
            width: !notDialog ? dialogWidth : undefined,
            hideRecordInfo: (...args) => {
              if (window.customWidgetViewIsActive) {
                emitter.emit('POST_MESSAGE_TO_CUSTOM_WIDGET', {
                  action: 'close-record-info',
                  value: {
                    recordId: this.props.recordId,
                  },
                });
              }

              if (isFunction(this.props.hideRecordInfo)) {
                this.props.hideRecordInfo(...args);
              }
            },
          }}
          setModalRightComp={
            allowAiAction &&
            (comp => {
              this.setState({ modalRightComp: comp });
              if (isFunction(this.props.setLandRightComp)) {
                this.props.setLandRightComp(comp);
              }
            })
          }
        />
      );
    }

    return !notDialog ? (
      <Modal
        {...dialogProps}
        // Quick selectors render under document.body; the modal must allow their inputs to keep focus.
        focusable={{ trap: false }}
        verticalAlign="bottom"
        closeSize={56}
        style={{ minWidth: 900 }}
        bodyStyle={{ padding: 0, position: 'relative' }}
      >
        {content}
      </Modal>
    ) : (
      <div className={cx('workSheetRecordInfo h100 withSaveShortcut', `createTimestamp-${this.didMountTimestamp}`)}>
        {content}
      </div>
    );
  }
}
