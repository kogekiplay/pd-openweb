import React, { useState } from 'react';
import { connect } from 'react-redux';
import { bindActionCreators } from 'redux';
import { useSetState } from 'react-use';
import cx from 'classnames';
import { saveAs } from 'file-saver';
import styled from 'styled-components';
import { Checkbox, Dialog, Icon, LoadDiv, PriceTip, QiniuUpload } from 'ming-ui';
import externalPortalAjax from 'src/api/externalPortal';
import type { RootState } from 'src/redux/types';
import * as actions from '../redux/actions';

const Wrap = styled.div`
  .listCon {
    background: var(--color-background-secondary);
    border-radius: var(--radius-sm);
    padding: 13px var(--space-4);
    display: flex;
  }
  .down,
  .uploadUser {
    color: var(--color-primary-text);
    &:hover {
      color: var(--color-primary-text) !important;
    }
    span {
      display: inline-block;
      vertical-align: middle;
    }
  }
`;

const downLoadByUrl = (url: string) => {
  window
    .mdyAPI(
      '',
      '',
      {},
      {
        ajaxOptions: {
          responseType: 'blob',
          type: 'GET',
          url: url,
        },
        customParseResponse: true,
      },
    )
    .then((data: any) => {
      let filename = `${_l('外部用户导入模板')}.xlsx`;
      saveAs(data, filename);
    });
};

function AddUserDialog(props: any) {
  const { appId, show, setAddUserDialog, getUserList, changeIsSendMsgs } = props;
  const [isSendMsgs, setIsSend] = useState(props.isSendMsgs);
  const [{ file, fileUrl }, setState] = useSetState<{ file: Partial<import('src/utils/uploader/types').UploaderFile> | null; fileUrl: string }>({ file: null, fileUrl: '' });
  const [loading, setLoading] = useState(false);

  const update = () => {
    setLoading(true);
    externalPortalAjax
      .editIsSendMsgs({
        appId,
        isSendMsgs,
      })
      .then(() => {
        changeIsSendMsgs(isSendMsgs);
        externalPortalAjax
          .importExAccounts({
            fileUrl: fileUrl,
            appId,
          })
          .then(
            res => {
              const { existedData = [], success } = res;
              setAddUserDialog(false);
              if (success) {
                getUserList();
              }

              if (existedData.length > 0) {
                return alert(_l('有%0个用户不能重复邀请', existedData.length), 3);
              } else if (success) {
                return alert(_l('邀请成功'));
              } else if (!success) {
                return alert(_l('邀请失败，请稍后再试'), 3);
              }

              setLoading(false);
            },
            () => {
              setLoading(false);
            },
          );
      });
  };

  return (
    <Dialog
      className=""
      width="580"
      visible={show}
      title={<span className="Font17 Bold">{_l('邀请用户')}</span>}
      okText={loading ? _l('确认邀请...') : _l('确认邀请')}
      onCancel={() => {
        setAddUserDialog(false);
      }}
      onOk={() => {
        if (loading) {
          return;
        }

        if (!fileUrl) {
          return alert(_l('请上传文件'), 3);
        }

        update();
      }}
    >
      <Wrap>
        <p className="textTertiary pAll0 mBottom10">
          {_l('上传成功后会发送短信/邮箱邀请用户注册外部门户')}
          <br />
          {_l('Excel表格第一行必须是字段名称，为保证短信发送成功请务必保证手机号真实有效，')}
          <span
            className="Hand down"
            onClick={() => {
              let ajaxUrl = md.global.Config.AjaxApiUrl + 'Download/GetExAccountImportTemplate?appId=' + appId;
              downLoadByUrl(ajaxUrl);
            }}
          >
            {_l('下载模版')}
          </span>
          <br />
        </p>
        {fileUrl ? (
          <React.Fragment>
            <div className="listCon">
              <span className="txt flex flexRow">
                <Icon className="Font18 TxtMiddle" type="new_excel" style={{ color: 'var(--color-success)' }} />
                <span className="mLeft8 mRight8 flex overflow_ellipsis Font13 WordBreak"> {((file || {}) as { name?: string }).name}</span>
              </span>
            </div>
            <div className="flexRow alignItemsCenter mTop10">
              <Checkbox
                className="TxtCenter InlineBlock Hand textSecondary"
                text={_l('邀请用户并发送短信/邮箱')}
                checked={isSendMsgs}
                onClick={() => {
                  setIsSend(!isSendMsgs);
                }}
              />
              {window.platformENV.isPlatform && <PriceTip />}
            </div>
          </React.Fragment>
        ) : (
          <React.Fragment>
            <QiniuUpload
              className={cx('Hand InlineBlock mTop6 uploadUser')}
              options={{
                filters: {
                  mime_types: [{ extensions: 'xlsx,xls,xlsm' }],
                },
                max_file_size: '4m',
              }}
              onAdd={up => {
                if (loading) return;
                setLoading(true);
                up.disableBrowse();
              }}
              onBeforeUpload={(_up, file) => {
                setState({ file });
              }}
              onUploaded={(up, file) => {
                up.disableBrowse(false);
                setLoading(false);
                setState({
                  file: file,
                  fileUrl: file.serverName! + file.key!,
                });
              }}
              onError={(up, err) => {
                up.disableBrowse(false);
                if (!err.uploadErrorHandled) {
                  alert(_l('文件上传失败'), 2);
                }

                setLoading(false);
                setState({
                  file: {},
                  fileUrl: '',
                });
              }}
            >
              {loading ? (
                <LoadDiv className="mTop6" />
              ) : (
                <React.Fragment>
                  <Icon className="Font18 TxtMiddle mRight6" type="cloud_upload" />
                  <span className=""> {_l('从Excel导入数据')}</span>
                </React.Fragment>
              )}
            </QiniuUpload>
          </React.Fragment>
        )}
      </Wrap>
    </Dialog>
  );
}

const mapStateToProps = (state: RootState) => ({
  portal: state.portal,
});
const mapDispatchToProps = (dispatch: any) => bindActionCreators(actions, dispatch);

export default connect(mapStateToProps, mapDispatchToProps)(AddUserDialog);
