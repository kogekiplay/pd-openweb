import { Component, Fragment } from 'react';
import { Select } from 'antd';
import _ from 'lodash';
import styled from 'styled-components';
import { Checkbox, Dialog, Icon } from 'ming-ui';
import { formatQuickFilter } from 'src/utils/filter';
import type { WorksheetFilterCondition, WorksheetFilters } from 'src/pages/worksheet/types';
import type { FormControl } from 'src/utils/controlTypes';

export interface ExportAttachmentProps {
  appId?: string | undefined;
  viewId?: string | undefined;
  worksheetId?: string | undefined;
  isCharge?: boolean | undefined;
  attachmentControls?: FormControl[] | undefined;
  quickFilter?: WorksheetFilterCondition[] | undefined;
  filtersGroup?: unknown;
  navGroupFilters?: unknown;
  selectRowIds?: (string | undefined)[] | undefined;
  searchArgs?: Partial<WorksheetFilters> | undefined;
  onCancel: () => void;
}

interface ExportAttachmentState {
  hyphen: string;
  hyphenValue: number;
  nameMethodValues: number[];
  selectControlIds: (string | undefined)[];
  generateFolder: boolean;
}

const hyphenList = [
  { value: 0, label: _l('空格') + '( )', optionLabel: ' ' },
  { value: 1, label: _l('破折号') + '(-)', optionLabel: '-' },
  { value: 2, label: _l('下划线') + '(_)', optionLabel: '_' },
  { value: 3, label: _l('点') + '(.)', optionLabel: '.' },
];

const nameMethodList = [
  { value: 0, name: _l('记录标题'), example: _l('张三') },
  { value: 1, name: _l('字段名'), example: _l('身份证照片') },
  { value: 2, name: _l('文件原始名'), example: _l('身份证人像面.jpg') },
];

const Container = styled.div`
  font-size: var(--font-md);
  .nameMethodWrap {
    align-items: center;
    height: 32px;
    .Checkbox {
      width: unset !important;
      margin-bottom: 0px;
    }
    .width6 {
      width: 6px;
    }
  }
`;

const { Option } = Select;

export default class ExportAttachmentDialog extends Component<ExportAttachmentProps, ExportAttachmentState> {
  private exporting = false;

  constructor(props: ExportAttachmentProps) {
    super(props);
    const { attachmentControls } = props;
    this.state = {
      hyphen: '-', // 示例
      hyphenValue: 1, //命名方式-连接符
      nameMethodValues: nameMethodList.map(it => it.value), // 选中命名方式
      selectControlIds:
        attachmentControls?.length === 1
          ? attachmentControls.map(it => it.controlId)
          : [], // 选中字段id
      generateFolder: false, // 为每行记录生成一个文件夹
    };
  }
  checkControlVisible(item: FormControl) {
    if (!item) return false;

    const advancedSetting = item.advancedSetting!;
    const alldownload = advancedSetting['alldownload'] || '1';
    const allowdownload = advancedSetting['allowdownload'] || '1';
    const isDownload = alldownload === '1' || allowdownload === '1';
    const controlPermissions = item.controlPermissions || '111';
    const fieldPermission = item.fieldPermission || '111';
    return fieldPermission[0] === '1' && controlPermissions[0] === '1' && isDownload;
  }

  handleExport = async () => {
    if (this.exporting) return;

    const {
      appId,
      viewId,
      worksheetId,
      quickFilter = [],
      filtersGroup = [],
      navGroupFilters,
      selectRowIds = [],
      searchArgs: { filterControls, keyWords, searchType } = {},
    } = this.props;
    const { selectControlIds, hyphenValue, generateFolder, nameMethodValues } = this.state;

    if (!selectControlIds.length) {
      alert(_l('至少选择一个附件字段'), 3);
      return;
    }

    const params = {
      appId,
      viewId,
      worksheetId,
      rowsEstablishRolderType: generateFolder,
      connectorType: hyphenValue,
      controlIDs: selectControlIds,
      fileJointNames: nameMethodValues,
      filterControls,
      keyWords,
      searchType,
      filtersGroup,
      navGroupFilters,
      fastFilters: formatQuickFilter(quickFilter),
      rowIds: selectRowIds,
      isGetWorksheet: true,
    };

    this.exporting = true;
    try {
      const res = await window.mdyAPI('', '', params, {
        ajaxOptions: {
          url: `${md.global.Config.AjaxApiUrl}File/DownloadRowsBatchFile`,
        },
        customParseResponse: true,
      });
      if (res && res.exception) {
        alert(res.exception, 2);
        return;
      }
    } catch {
      alert(_l('导出失败，请稍后重试'), 2);
      return;
    } finally {
      this.exporting = false;
    }

    this.props.onCancel();
  };

  override render() {
    const { onCancel = () => {}, attachmentControls = [], isCharge } = this.props;
    const { hyphen, hyphenValue, nameMethodValues = [], selectControlIds = [], generateFolder } = this.state;

    const exampleArr = nameMethodList.filter(it => _.includes(nameMethodValues, it.value));
    const visibleAttachmentControls = attachmentControls.filter(item => this.checkControlVisible(item));
    const selectedCount = visibleAttachmentControls.filter(item =>
      _.includes(selectControlIds, item.controlId),
    ).length;

    return (
      <Dialog
        visible
        anim={false}
        title={_l('批量导出附件')}
        width={530}
        okText={_l('导出')}
        onCancel={onCancel}
        onOk={this.handleExport}
      >
        <Container>
          <div className="textTertiary mBottom30">
            {_l('选择需要导出的附件字段，导出附件总数不超过1000个，总大小不超过1GB')}
          </div>
          <div className="bold mBottom10">{_l('选择导出的附件字段')}</div>
          <Checkbox
            size="small"
            text={_l('全选')}
            checked={visibleAttachmentControls.length > 0 && selectedCount === visibleAttachmentControls.length}
            clearselected={selectedCount > 0 && selectedCount < visibleAttachmentControls.length}
            disabled={!visibleAttachmentControls.length}
            onClick={(checked: boolean) =>
              this.setState({
                selectControlIds: checked
                  ? []
                  : visibleAttachmentControls.map(item => item.controlId),
              })
            }
          />
          {visibleAttachmentControls.map(item => {
            return (
              <Checkbox
                key={item.controlId}
                size="small"
                text={
                  <Fragment>
                    {item.controlName || ''}
                    {isCharge && !this.checkControlVisible(item) && (
                      <Icon type="workflow_hide" className="Font14 textTertiary mLeft5" />
                    )}
                  </Fragment>
                }
                checked={_.includes(selectControlIds, item.controlId)}
                onClick={(checked: boolean) => {
                  let copyIds = [...selectControlIds];
                  copyIds = checked ? copyIds.filter(v => v !== item.controlId) : copyIds.concat(item.controlId);
                  this.setState({ selectControlIds: copyIds });
                }}
              ></Checkbox>
            );
          })}
          <div className="bold mTop20">{_l('命名方式')}</div>
          <div className="nameMethodWrap flexRow">
            {nameMethodList.map((it, index) => {
              return (
                <Fragment key={it.value}>
                  <Checkbox
                    size="small"
                    text={it.name}
                    checked={_.includes(nameMethodValues, it.value)}
                    onClick={(checked: boolean) => {
                      if (nameMethodValues.length <= 1 && checked) {
                        return alert(_l('至少选择一种命名方式'), 3);
                      }

                      let copyNameMethodValues = [...nameMethodValues];
                      copyNameMethodValues = checked
                        ? copyNameMethodValues.filter(v => v !== it.value)
                        : copyNameMethodValues.concat(it.value);
                      this.setState({ nameMethodValues: copyNameMethodValues });
                    }}
                  ></Checkbox>
                  {index < nameMethodList.length - 1 && <span className="mLeft16 mRight16 width6">{hyphen}</span>}
                </Fragment>
              );
            })}

            {nameMethodValues.length > 1 && (
              <Fragment>
                <span className="mLeft40 mRight7">{_l('连接符')}</span>
                <Select<number, { optionLabel: string }>
                  style={{ width: 65 }}
                  popupMatchSelectWidth={false}
                  styles={{ popup: { root: { width: 120 } } }}
                  optionLabelProp="optionLabel"
                  value={hyphenValue}
                  onChange={(value, option) => {
                    this.setState({ hyphen: (option as { optionLabel: string }).optionLabel, hyphenValue: value });
                  }}
                >
                  {hyphenList.map((v, index) => (
                    <Option key={index} value={v.value} optionLabel={v.optionLabel}>
                      {v.label}
                    </Option>
                  ))}
                </Select>
              </Fragment>
            )}
          </div>
          {!_.isEmpty(nameMethodValues) && (
            <div className="textTertiary mTop10 Font13">
              {_l('示例：')}
              {exampleArr.map((v, i) => {
                return (
                  <Fragment key={i}>
                    <span>{v.example}</span>
                    {i < exampleArr.length - 1 && <span>{hyphen}</span>}
                  </Fragment>
                );
              })}
            </div>
          )}
          <div className="bold mBottom10 mTop30">{_l('选项')}</div>
          <Checkbox
            size="small"
            text={_l('为每行记录生成一个文件夹')}
            checked={generateFolder}
            onClick={(checked: boolean) => this.setState({ generateFolder: !checked })}
          />
          <div className="textTertiary Font13">
            {_l('文件夹名和附件名的最大长度为90个汉字。超限的文件不会被导出。')}
          </div>
        </Container>
      </Dialog>
    );
  }
}
