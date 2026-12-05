import React from 'react';
import { saveAs } from 'file-saver';
import moment from 'moment';
import PropTypes from 'prop-types';
import styled from 'styled-components';
import { Icon } from 'ming-ui';
import PublicAppLangDropdown from 'src/components/PublicAppLangDropdown';
import { browserIsMobile } from 'src/utils/common';

const PublicqueryHeader = styled.div`
  width: 100%;
  height: 54px;
  overflow: hidden;
  display: flex;
  align-items: center;
  gap: var(--space-2);
  > span.ellipsis {
    min-width: 0;
  }
  .btn {
    height: 36px;
    opacity: 1;
    background: var(--color-primary-solid);
    border-radius: var(--radius-sm);
    font-size: var(--font-sm);
    font-weight: 700;
    color: var(--color-on-primary);
    line-height: 36px;
    min-width: 88px;
    padding: 0 var(--space-3);
    text-align: center;
    flex-shrink: 0;
    white-space: nowrap;
    box-sizing: border-box;
    cursor: pointer;
    &:hover {
      background: var(--color-primary-solid-hover);
    }
  }
`;
class WorksheetShareHeader extends React.Component<any, any> {
  static override propTypes = {
    switchSearch: PropTypes.func,
    pageSize: PropTypes.number,
    filterControls: PropTypes.array,
  };

  /**
   * 导出文件
   */
  exportExcel = async () => {
    const {
      publicqueryRes = {},
      appId,
      viewId,
      worksheetId,
      projectId,
      shareId,
      rowIds,
      controlsId,
      pageSize,
      filterControls,
    } = this.props;

    const args = {
      accountId: md.global.Account.accountId,
      worksheetId,
      appId,
      viewId,
      projectId,
      exportControlsId: (controlsId || []).concat(['rowid']),
      filterControls: filterControls || [],
      columnRpts: null,
      keyWords: '',
      searchType: 1,
      rowIds: rowIds || [],
      systemColumn: [],
      isSort: true,
      fastFilters: [],
      navGroupFilters: [],
      queryId: shareId,
      pageIndex: 1,
      pageSize,
    };

    const res = await window.mdyAPI('', '', args, {
      ajaxOptions: {
        responseType: 'blob',
        url: `${md.global.Config.WorksheetDownUrl}/ExportExcel/Query`,
      },
      customParseResponse: true,
    });

    // 将响应转换成文件
    const blob = new Blob([res], {
      type: 'application/vnd.ms-excel',
    });

    // 设置文件名称
    const now = new Date();
    const date = moment(now).format('YYYYMMDDhhmmss');

    // 下载文件
    saveAs(blob, `${publicqueryRes.title}_${date}.xlsx`);
  };

  override render() {
    const { publicqueryRes = {}, exported = false, switchSearch, appId, projectId } = this.props;

    return (
      <div className="WorksheetShareHeaderBox">
        <div className="HeaderBox">
          <PublicqueryHeader>
            <span className="Font17 flex ellipsis">{publicqueryRes.title || _l('公开查询')}</span>
            <PublicAppLangDropdown className="mRight12" appId={appId} projectId={projectId} />
            {exported && !browserIsMobile() && (
              <Icon
                onClick={() => this.exportExcel()}
                className="Font20 textTertiary hoverColorPrimary pointer mRight16"
                icon="worksheet_export"
              />
            )}
            <div className="btn" onClick={switchSearch}>
              {_l('继续查询')}
            </div>
          </PublicqueryHeader>
        </div>
      </div>
    );
  }
}

export default WorksheetShareHeader;
