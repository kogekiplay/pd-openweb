import { Fragment, useEffect, useState } from 'react';
import JsonView from '@mingdaocom/json-view';
import cx from 'classnames';
import _ from 'lodash';
import { any, func } from 'prop-types';
import styled from 'styled-components';
import { Dialog, LoadDiv, ScrollView } from 'ming-ui';
import { isChartDarkMode, subscribeChartThemeChange } from 'src/common/theme/chartTheme';
import flowNode from '../../../../api/flowNode';
import { ACTION_ID, NODE_TYPE } from '../../../enum';

const Footer = styled.div`
  background: var(--color-background-secondary);
  padding: 0 var(--space-6);
  align-items: center;
  height: 60px;
  &.workflowDetailFooterWhile {
    background: var(--color-background-primary);
  }
  .footerSaveBtn,
  .footerCancelBtn {
    height: 36px;
    line-height: 36px;
    display: inline-block;
    padding: 0 var(--space-8);
    border-radius: var(--radius-sm);
    cursor: pointer;
    font-size: var(--font-md);
    box-sizing: border-box;
  }
  .footerSaveBtn {
    color: var(--color-on-primary);
  }
  .footerCancelBtn {
    border-width: 1px;
    border-style: solid;
  }
`;

DetailFooter.propTypes = {
  isCorrect: any,
  onSave: func,
  closeDetail: func,
};

const hideNodeType = [5, 10, 11, 12, 15, 17, 18, 19, 27];

export default function DetailFooter({
  isCorrect,
  onSave,
  closeDetail,
  isIntegration,
  processId,
  selectNodeId,
  instanceId,
  selectNodeType,
  flowInfo,
  debugEvents,
}: {
  isCorrect?: boolean | undefined;
  onSave: () => void;
  closeDetail?: (() => void) | undefined;
  isIntegration?: boolean | undefined;
  processId?: string | undefined;
  selectNodeId?: string | undefined;
  instanceId?: string | undefined;
  selectNodeType?: number | undefined;
  flowInfo?: { parentId?: string | undefined } | undefined;
  debugEvents?: readonly number[] | undefined;
}) {
  const [source, setSource] = useState(null);
  const [showDialog, setShowDialog] = useState(false);
  const [isDark, setIsDark] = useState<boolean>(() => isChartDarkMode());

  useEffect(() => subscribeChartThemeChange(() => setIsDark(isChartDarkMode())), []);

  const getSource = () => {
    setShowDialog(true);

    if (!source) {
      flowNode.getNodeDetailHistory({ processId, nodeId: selectNodeId, instanceId }).then(res => {
        if (_.includes([NODE_TYPE.SEARCH, NODE_TYPE.ACTION], selectNodeType)) {
          res = {
            worksheetId: res.appId,
            rowId: res.sureSourceId,
          };
        }

        if (selectNodeType === NODE_TYPE.FORMULA) {
          res = {
            result: res.sureSourceId,
          };
        }

        if (selectNodeType === NODE_TYPE.GET_MORE_RECORD && !_.includes([ACTION_ID.BATCH_UPDATE], res.actionId)) {
          res = {
            worksheetId: res.appId || '',
            rowIds: res.sourceIds || [],
          };
        }

        if (_.includes([NODE_TYPE.CODE, NODE_TYPE.JSON_PARSE, NODE_TYPE.PLUGIN], selectNodeType)) {
          res = safeParse(res);
        }

        setSource(res);
      });
    }
  };

  useEffect(() => {
    setSource(null);
  }, [selectNodeId]);

  // 执行数据
  if ((_.includes(debugEvents, -1) || _.includes(debugEvents, 0)) && instanceId) {
    if (_.includes(hideNodeType, selectNodeType!)) return null;

    return (
      <Fragment>
        <Footer className="flexRow">
          <span className="footerSaveBtn bgColorPrimary hoverBgColorPrimaryDark mRight10" onClick={getSource}>
            {_l('查看输出数据')}
          </span>
        </Footer>
        {showDialog && (
          <Dialog
            className="workflowDetailExecDialog"
            visible
            type="fixed"
            title={_l('查看输出数据')}
            width={1080}
            footer={null}
            onCancel={() => setShowDialog(false)}
          >
            <div className="flexRow h100 breakAll">
              {source === null ? (
                <LoadDiv className="mTop10" />
              ) : (
                <ScrollView className="flex">
                  <JsonView theme={isDark ? 'dark' : 'light'} data={source} />
                </ScrollView>
              )}
            </div>
          </Dialog>
        )}
      </Fragment>
    );
  }

  if (flowInfo!.parentId || instanceId) return null;

  return (
    <Footer className={cx('flexRow', { workflowDetailFooterWhile: isIntegration })}>
      <span
        className={cx('footerSaveBtn bgColorPrimary hoverBgColorPrimaryDark mRight10', { Alpha5: !isCorrect })}
        onClick={onSave}
      >
        {_l('保存')}
      </span>

      <span
        className="footerCancelBtn borderColorPrimary hoverBorderColorPrimaryDark colorPrimary hoverColorPrimaryDark"
        onClick={closeDetail}
      >
        {_l('取消')}
      </span>
    </Footer>
  );
}
