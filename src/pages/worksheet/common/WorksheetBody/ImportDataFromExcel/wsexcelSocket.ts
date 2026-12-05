import _ from 'lodash';
import { antNotification } from 'ming-ui';

interface WsexcelResult {
  accountIds: string[];
  addCount: number;
  errorCount: number;
  repeatCount: number;
  skipCount: number;
  updateCount: number;
  id: string;
  wsServiceErrorCount: number;
  repeated: number;
  isErrorMsg: boolean;
}

export const wsexcelSocketInit = () => {
  if (!window.IM) return;

  IM.socket.on(
    'wsexcel',
    ({
      accountIds,
      addCount,
      errorCount,
      repeatCount,
      skipCount,
      updateCount,
      id,
      wsServiceErrorCount,
      repeated,
      isErrorMsg,
    }: WsexcelResult) => {
      if (_.includes(accountIds, md.global.Account.accountId)) {
        const formatNum = (num: number) => {
          return num.toString().replace(/(\d{1,3})(?=(?:\d{3})+$)/g, '$1,');
        };

        const aCount = addCount;
        const eCount = errorCount;
        const rCount = repeatCount;
        const sCount = skipCount;
        const uCount = updateCount;

        const title = () => {
          const txt1 = [
            repeated !== 3 ? _l('新增%0行', formatNum(aCount)) : '',
            uCount || repeated === 3 ? _l('更新%0行', formatNum(uCount)) : '',
            eCount ? _l('其中%0行错误', formatNum(eCount)) : '',
          ]
            .filter(o => o)
            .join(', ');
          const txt2 =
            sCount && rCount && sCount - rCount
              ? '；' +
                _l('跳过%0行（%1行重复，%2行错误）', formatNum(sCount), formatNum(rCount), formatNum(sCount - rCount))
              : sCount && rCount
                ? '；' + _l('跳过%0行重复', formatNum(sCount))
                : sCount
                  ? '；' + _l('跳过%0行错误', formatNum(sCount))
                  : '';

          return txt1 + txt2;
        };

        antNotification.close(id);
        antNotification.success({
          key: 'wsServiceErrorCountDialog',
          message: _l('导入完成'),
          description: wsServiceErrorCount > 0 ? _l('导入完成，部分数据未导入。请查看错误报告后重试') : title(),
          btnText: isErrorMsg ? _l('查看错误报告') : '',
          onBtnClick: () => {
            void import('./ErrorDialog')
              .then(({ default: openErrorDialog }) => {
                openErrorDialog({ fileKey: id, isBatch: false, isAttachment: false });
                antNotification.close('wsServiceErrorCountDialog');
              })
              .catch((error: unknown) => {
                console.error('Failed to open Excel import error report', error);
                alert(_l('打开错误报告失败，请重试'), 2);
              });
          },
        });
      }
    },
  );
};
