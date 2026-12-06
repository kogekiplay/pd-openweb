import { Component } from 'react';
import { connect } from 'react-redux';
import cx from 'classnames';
import _ from 'lodash';
import styled from 'styled-components';
import { BgIconButton, Button, LoadDiv } from 'ming-ui';
import sheetAjax from 'src/api/worksheet';
import mingoCreateIcon from 'src/components/Mingo/assets/ai_create_date.svg';
import { MINGO_TASK_TYPE } from 'src/components/Mingo/ChatBot/enum';
import NewRecord from 'src/pages/worksheet/common/newRecord';
import type { RootState } from 'src/redux/types';
import { navigateTo } from 'src/router/navigateTo';
import { emitter } from 'src/utils/common';
import type { RecordRow } from 'src/utils/controlTypes';
import withRouter from '../../router/withRouter';
import successPng from './success.png';
import './index.less';

const ScaleButton = styled(BgIconButton.Group)`
  position: absolute;
  z-index: 2;
  right: 12px;
  top: 30px;
`;
const Success = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  img {
    width: 120px;
  }
  .status {
    font-size: 17px;
    color: var(--color-text-secondary);
    margin: var(--space-6) 0 var(--space-8);
  }
`;
const STATUS = {
  NORMAL: 1,
  SUCCESS: 2,
  ERROR: 3,
};
let NewRecordLand = class NewRecordLand extends Component<any, any> {
  constructor(props: NewRecordLand['props']) {
    super(props);
    this.state = {
      isLarge: localStorage.getItem('NEW_RECORD_IS_LARGE') === 'true',
      status: STATUS.NORMAL,
      allowMingoCreate: false,
    };
    this.handleMingoCreateRecordActive = this.handleMingoCreateRecordActive.bind(this);
    this.handleWorksheetInfoReady = this.handleWorksheetInfoReady.bind(this);
  }

  override componentDidMount() {
    emitter.on('MINGO_CREATE_RECORD_ACTIVE', this.handleMingoCreateRecordActive);
  }

  override componentWillUnmount() {
    emitter.off('MINGO_CREATE_RECORD_ACTIVE', this.handleMingoCreateRecordActive);
  }

  handleAddWorksheetRow(args: Parameters<typeof sheetAjax.addWorksheetRow>[0], callBack?: (row: RecordRow) => void) {
    sheetAjax.addWorksheetRow(args).then(res => {
      if (res && res.data) {
        alert(_l('添加成功'));

        if (callBack) {
          callBack(res.data);
        }
      } else {
        alert(_l('添加失败,请稍后重试'), 2);
      }
    });
  }

  handleMingoCreateRecordActive(value: boolean) {
    this.setState({
      mingoActive: value,
    });
  }

  handleWorksheetInfoReady(worksheetInfo = {}) {
    this.setState({
      allowMingoCreate: String(_.get(worksheetInfo, 'advancedSetting.aifillin')) !== '1',
    });
  }

  override render() {
    const {
      match = {},
      appPkg = {},
      createOptions,
      defaultCreateRecordParams = {},
      isMingoCreate,
      onClose,
      onAdd = () => {},
    } = this.props;
    const { appId, worksheetId, viewId, didMountTimestamp } = createOptions || match.params || {};
    const { isLarge, status, mingoActive, allowMingoCreate } = this.state;

    if (!appPkg.id) {
      return (
        <div className="newRecordLand">
          <LoadDiv />
        </div>
      );
    }

    return (
      <div
        className={cx('newRecordLand', {
          isMingoCreate,
        })}
        style={
          isLarge
            ? {
                width: 'calc(100% - 64px)',
                maxWidth: '1600px',
              }
            : {}
        }
      >
        {status === STATUS.NORMAL && (
          <ScaleButton gap={12}>
            {!mingoActive && !md.global.SysSettings.hideAIBasicFun && allowMingoCreate && (
              <BgIconButton
                className="mingoCreate"
                text={_l('AI 填写')}
                iconComponent={<img src={mingoCreateIcon} />}
                onClick={() => {
                  window.mingoPendingStartTask = {
                    type: MINGO_TASK_TYPE.CREATE_RECORD_ASSIGNMENT,
                  };
                  emitter.emit('SET_MINGO_VISIBLE');
                }}
              />
            )}
            {isMingoCreate && (
              <BgIconButton
                tooltip={_l('清空')}
                icon="clean"
                onClick={() => {
                  emitter.emit('MINGO_NEW_RECORD_CLEAN');
                }}
              />
            )}
            <BgIconButton
              icon={isLarge ? 'worksheet_narrow' : 'worksheet_enlarge'}
              tooltip={isLarge ? _l('缩小') : _l('放大')}
              onClick={() => {
                safeLocalStorageSetItem('NEW_RECORD_IS_LARGE', String(!isLarge));
                this.setState({
                  isLarge: !isLarge,
                });
              }}
            />
            <BgIconButton icon="close" onClick={onClose} />
          </ScaleButton>
        )}
        {status !== STATUS.NORMAL && (
          <div
            className="errorCon shadow"
            style={{
              height: window.innerHeight - 130 + 'px',
            }}
          >
            {status === STATUS.ERROR && _l('您没有新建记录权限，请联系该应用管理员')}
            {status === STATUS.SUCCESS && (
              <Success>
                <img src={successPng} alt="" />
                <span className="status">{_l('创建成功')}</span>
                <div>
                  <Button
                    onClick={() =>
                      this.setState({
                        status: STATUS.NORMAL,
                      })
                    }
                  >
                    {_l('继续创建')}
                  </Button>
                  <Button
                    type="ghost"
                    className="mLeft10"
                    onClick={() => navigateTo(`/worksheet/${worksheetId}${viewId ? `/view/${viewId}` : ''}`)}
                  >
                    {_l('查看我的数据')}
                  </Button>
                </div>
              </Success>
            )}
          </div>
        )}
        {status === STATUS.NORMAL && (
          <div
            className="newRecordCon"
            style={{
              minHeight: window.innerHeight - 130 + 'px',
            }}
          >
            <NewRecord
              noDisableClick
              showFillNext
              isMingoCreate={isMingoCreate}
              needCache={!isMingoCreate}
              didMountTimestamp={didMountTimestamp}
              notDialog
              className="flexColumn"
              appId={appId}
              viewId={viewId}
              worksheetId={worksheetId}
              addType={1}
              visible
              onWorksheetInfoReady={this.handleWorksheetInfoReady}
              changeWorksheetStatusCode={() =>
                this.setState({
                  status: STATUS.ERROR,
                })
              }
              onAdd={(row: RecordRow, { continueAdd }: { continueAdd?: boolean }) => {
                if (isMingoCreate) {
                  if (continueAdd) {
                    emitter.emit('MINGO_CREATE_RECORD_CLEAN', row);
                  } else {
                    onAdd(row);
                    onClose();
                  }

                  return;
                }

                if (!continueAdd) {
                  this.setState({
                    status: STATUS.SUCCESS,
                  });
                }
              }}
              hideNewRecord={onClose}
              {...defaultCreateRecordParams}
            />
          </div>
        )}
      </div>
    );
  }
};
NewRecordLand = withRouter(
  connect(({ appPkg }: RootState) => ({
    appPkg,
  }))(NewRecordLand),
);
export default NewRecordLand;
