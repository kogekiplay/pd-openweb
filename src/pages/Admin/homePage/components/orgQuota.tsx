import { Fragment } from 'react';
import { Progress } from 'antd';
import _ from 'lodash';
import { Icon } from 'ming-ui';
import { Button, Tooltip } from 'ming-ui/antd-components';
import { navigateTo } from 'src/router/navigateTo';
import { pathCompletion } from 'src/utils/common';
import { getFeatureStatus } from 'src/utils/project';
import PurchaseExpandPack from '../../components/PurchaseExpandPack';
import { PERMISSION_ENUM } from '../../enum';
import { UPLOAD_COUNT } from '../config';
import { TitleWrap } from '../styled';
import { formatFileSize, getValue } from '../utils';

const UNLIMITED_COUNT = 2147483647;

// 租住管理首页-组织额度
export default function orgQuota(props: {
  projectId: string;
  data: Partial<HapApi.MD.Web.Ajax.ResultModel.Project.ProjectModel>;
  routerLocation?: unknown;
  trialAuthenticate?: boolean | undefined;
  isFree?: boolean | undefined;
  isTrial?: boolean | undefined;
  isMingdaoSaas?: boolean | undefined;
  authority: number[];
  updateData?: (data: { balanceManageVisible: boolean }) => void;
}) {
  const { projectId, data, isFree, isTrial, isMingdaoSaas, authority, updateData = () => {} } = props;
  const analysisPermission = authority.includes(PERMISSION_ENUM.USER_ANALYTICS);
  const IsPlatformLocal = window.platformENV.isPlatform;
  const hasBalance = IsPlatformLocal && authority.includes(PERMISSION_ENUM.FINANCE);
  const isCloseProject = !_.find(md.global.Account.projects, l => l.projectId === projectId);

  const getNoLimit = (key: string) => {
    if (isCloseProject) return false;

    switch (key) {
      case 'limitApkCount':
      case 'limitWorksheetCount':
      case 'limitAllWorksheetRowCount':
      case 'limitDataPipelineRowCount':
      case 'limitDataPipelineJobCount':
      case 'limitAggregationTableCount':
      case 'limitDataPipelineEtlJobCount':
      case 'limitVectorKnowledgeCount':
      case 'limitVectorKnowledgeChunkCount':
        return (data as Record<string, number | undefined>)[key]! >= UNLIMITED_COUNT;
      case 'limitExecCount':
        return (data as Record<string, number | undefined>)[key]! >= 1000000000;
    }

    return false;
  };

  const getCountProcess = (key: string, limit: string) => {
    if (getValue((data as Record<string, number | undefined>)[limit]!) === '-' || getNoLimit(limit)) return 1;

    let percent: number | string = 0;

    if (
      [
        'effectiveDataPipelineRowCount',
        'useExecCount',
        'effectiveAggregationTableCount',
        'effectiveExternalUserCount',
        'effectiveApkCount',
        'effectiveWorksheetCount',
        'effectiveWorksheetRowCount',
        'effectiveVectorKnowledgeCount',
        'effectiveVectorKnowledgeChunkCount',
      ].includes(key)
    ) {
      percent =
        (data as Record<string, number | undefined>)[key]! / (data as Record<string, number | undefined>)[limit]! > 0 && ((data as Record<string, number | undefined>)[key]! / (data as Record<string, number | undefined>)[limit]!) * 10000 <= 1
          ? 0.01
          : (((data as Record<string, number | undefined>)[key]! / (data as Record<string, number | undefined>)[limit]!) * 100).toFixed(2);
    } else {
      percent = (((data as Record<string, number | undefined>)[key]! / (getValue((data as Record<string, number | undefined>)[limit]!) * Math.pow(1024, 3))) * 100).toFixed(2);
    }

    return percent;
  };

  const getAllowAdd = (key: string) => {
    switch (key) {
      case 'limitExternalUserCount':
      case 'limitVectorKnowledgeChunkCount':
        return !isFree && !isTrial;
      default:
        return !getNoLimit(key) && !isCloseProject;
    }
  };

  const getUsage = (key: string) => {
    if (getValue((data as Record<string, number | undefined>)[key]!) === '-' || getNoLimit(key)) return _l('不限');

    let value = key === 'effectiveApkStorageCount' ? formatFileSize((data as Record<string, number | undefined>)[key]!) : getValue((data as Record<string, number | undefined>)[key]!);
    let overMillion = false;
    let overTenThousand = false;

    if (key !== 'effectiveApkStorageCount') {
      overMillion = (data as Record<string, number | undefined>)[key]! >= 100000000;
      overTenThousand = (data as Record<string, number | undefined>)[key]! >= 10000;
      value = overMillion
        ? _.floor(getValue((data as Record<string, number | undefined>)[key]! / 100000000), 4)
        : overTenThousand
          ? getValue((data as Record<string, number | undefined>)[key]! / 10000)
          : value;
    }

    switch (key) {
      case 'effectiveApkStorageCount':
        return value;
      case 'effectiveWorksheetRowCount':
      case 'limitWorksheetRowCount':
      case 'limitAllWorksheetRowCount':
      case 'effectiveDataPipelineRowCount':
      case 'limitDataPipelineRowCount':
        return overMillion ? _l('%0 亿+行', value) : overTenThousand ? _l('%0 万行', value) : _l('%0 行', value);
      case 'useExecCount':
      case 'limitExecCount':
        return overMillion ? _l('%0 亿+次', value) : overTenThousand ? _l('%0 万次', value) : _l('%0 次', value);
      case 'effectiveExternalUserCount':
      case 'limitExternalUserCount':
        return overMillion ? _l('%0 亿+人', value) : overTenThousand ? _l('%0 万人', value) : _l('%0 人', value);
      case 'effectiveApkCount':
      case 'limitApkCount':
      case 'effectiveWorksheetCount':
      case 'limitWorksheetCount':
      case 'effectiveAggregationTableCount':
      case 'limitAggregationTableCount':
      case 'effectiveDataPipelineJobCount':
      case 'limitDataPipelineJobCount':
      case 'effectiveDataPipelineEtlJobCount':
      case 'limitDataPipelineEtlJobCount':
      case 'effectiveVectorKnowledgeCount':
      case 'limitVectorKnowledgeCount':
        return overMillion ? _l('%0 亿+个', value) : overTenThousand ? _l('%0 万个', value) : _l('%0 个', value);
      case 'effectiveVectorKnowledgeChunkCount':
      case 'limitVectorKnowledgeChunkCount':
        return overMillion ? _l('%0 亿+块', value) : overTenThousand ? _l('%0 万块', value) : _l('%0 块', value);
      default:
    }
  };

  const getCountText = (key: string, limit: string) => {
    const isAttachmentUpload = key === 'effectiveApkStorageCount'; // 附件上传量
    const percentValue =
      getValue((data as Record<string, number | undefined>)[limit]!) === '-' || getNoLimit(limit) || (data as Record<string, number | undefined>)[limit]! === 0 ? undefined : getCountProcess(key, limit);

    return (
      <div className="useCount">
        <div>
          {_l('已用:')} <span className="mLeft3">{getUsage(key)}</span>
          {percentValue && !_.isNaN(Number(percentValue)) && (
            <span className="percentResult">
              <span className="line">|</span>
              {percentValue}%
            </span>
          )}
        </div>
        <div className="flex TxtRight">
          <span className="mLeft4">{isAttachmentUpload ? `${getValue((data as Record<string, number | undefined>)[limit]!)}GB` : getUsage(limit)}</span>
        </div>
      </div>
    );
  };

  // 首页卡片统计组织合计，单表授权上限只用于说明。
  const worksheetRowHelp = [_l('统计组织内所有工作表加起来的总行数上限。')];
  const singleRowLimit = data.limitWorksheetRowCount;

  if (
    typeof singleRowLimit === 'number' &&
    Number.isFinite(singleRowLimit) &&
    singleRowLimit >= 0 &&
    singleRowLimit < UNLIMITED_COUNT
  ) {
    worksheetRowHelp.push(_l('另注意：单张工作表最多支持 %0。', getUsage('limitWorksheetRowCount')));
  }

  return (
    <Fragment>
      <TitleWrap>
        <span className="flex overflow_ellipsis">{_l('组织额度')}</span>
        {analysisPermission && (
          <span className="titleBtn" onClick={() => navigateTo(`/admin/analytics/${projectId}`)}>
            <Icon icon="stats_line_chart" className="colorPrimary Font16 mRight3" />
            {_l('使用分析')}
          </span>
        )}
      </TitleWrap>
      <div className="infoWrap infoWrapCopy">
        <div className="infoBox pRight0">
          <div className="userInfo">
            <div className="content">
              <ul>
                {UPLOAD_COUNT.filter(item => (IsPlatformLocal || isMingdaoSaas ? item : item.isLocalFilter)).map(
                  item => {
                    const { key, limit, text, link, click, featureId, routePath = undefined, autoPurchase } = item;

                    if (featureId && !getFeatureStatus(projectId, featureId)) return undefined;

                    const percentValue = (data as Record<string, number | undefined>)[key]! === 0 ? 0 : getCountProcess(key, limit);

                    return (
                      <li
                        key={key}
                        className="Hand"
                        onClick={() => {
                          if (
                            [
                              'effectiveDataPipelineRowCount',
                              'effectiveDataPipelineJobCount',
                              'effectiveDataPipelineEtlJobCount',
                            ].includes(key)
                          ) {
                            localStorage.setItem('currentProjectId', projectId);
                            return location.assign(pathCompletion('/integration/task'));
                          }

                          link && navigateTo(`/admin/${link}/${projectId}`);
                        }}
                      >
                        <div className="workflowTitle flexRow">
                          <div className="flex">
                            <span className="Font15 Bold">{text}</span>
                            {key === 'effectiveWorksheetRowCount' && (
                              <Tooltip trigger={['hover', 'focus']} title={worksheetRowHelp.join('\n')}>
                                <Button
                                  type="text"
                                  size="small"
                                  aria-label={_l('说明')}
                                  icon={<Icon icon="help_outline" className="Font13 textTertiary" />}
                                  onClick={e => e.stopPropagation()}
                                />
                              </Tooltip>
                            )}
                            {key === 'effectiveApkStorageCount' && (
                              <Tooltip placement="top" title={_l('应用中本年的附件上传量，上传即占用，删除不会恢复')}>
                                <span className="icon-help1 Font13 textTertiary" />
                              </Tooltip>
                            )}
                          </div>
                          {link && (
                            <span className="textTertiary Bold Font13 hoverColorPrimary detailBtn">{_l('查看')}</span>
                          )}
                          {!!item.PurchaseExpandPack && getAllowAdd(limit) && (
                            <PurchaseExpandPack
                              className="mLeft12 Bold Hover_theme"
                              text={_l('扩容')}
                              type={click}
                              projectId={projectId}
                              routePath={routePath}
                            />
                          )}
                        </div>
                        <Progress
                          showInfo={false}
                          style={{ margin: '7px 0', textAlign: 'left' }}
                          railColor="var(--color-border-secondary)"
                          strokeColor={
                            _.isNaN(Number(percentValue))
                              ? 'var(--color-border-secondary)'
                              : (percentValue as number) > 90
                                ? { from: 'var(--color-error)', to: 'var(--color-error-hover)' }
                                : { from: 'var(--color-primary)', to: 'var(--color-primary-light)' }
                          }
                          /* antd 6：strokeWidth 已废弃（"[antd: Progress] `strokeWidth` is deprecated.
                             Please use `size` instead."）。line 型的 size 是 [宽, 高]，宽可以给字符串，
                             所以用 '100%' 保持原来的撑满容器，高仍是 4 —— 实测替换前后都是 高4 / 宽300。 */
                          size={['100%', 4]}
                          percent={percentValue as number}
                        />
                        {getCountText(key, limit)}
                        {isMingdaoSaas && hasBalance && !!autoPurchase && !(data as Record<string, boolean | undefined>)[autoPurchase!] && (
                          <span
                            className="mTop10 InlineBlock textSecondary Font13 Underline hoverColorPrimary"
                            onClick={e => {
                              e.stopPropagation();
                              updateData({ balanceManageVisible: true });
                            }}
                          >
                            {_l('启用自动增补')}
                          </span>
                        )}
                        {(data as Record<string, boolean | undefined>)[autoPurchase!] && item.autoPurchaseText && (
                          <div className="mTop10 textSecondary Font13 mul2_overflow_ellipsis">
                            {item.autoPurchaseText}
                          </div>
                        )}
                      </li>
                    );
                  },
                )}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </Fragment>
  );
}
