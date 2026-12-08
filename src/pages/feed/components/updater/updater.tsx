import type { MentionDraftData, MentionsInputElement } from 'src/components/MentionsInput';
import type { GroupSelectionValue } from 'src/ming-ui/functions/quickSelectGroup/types';
import type { FeedAttachment, FeedPost } from '../../types';
import type { AppDispatch } from 'src/redux/types';
import PostMarkdownEditor, { type PostMarkdownEditorHandle } from 'src/components/comment/PostMarkdownEditor';
import { toSyntaxMessage } from 'src/components/comment/utils/markdownMessageSyntax';
import { getDraftMarkdown } from './draft';
import React from 'react';
import { connect } from 'react-redux';
import cx from 'classnames';
import _ from 'lodash';
import PropTypes from 'prop-types';
import { Icon } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import { SelectGroupTrigger } from 'ming-ui/functions/quickSelectGroup';
import Emotion from 'src/components/emotion/emotion';
import UploadFiles from 'src/components/UploadFiles';
import type { RootState } from 'src/redux/types';
import { addSuccess } from '../../redux/postActions';
import MyUpdater from '../common/myupdater/myupdater';
import './updater.css';

/**
 * 动态发布器
 */
export interface UpdaterProps {
  projectId?: string | null | undefined;
  groupId?: string | null | undefined;
  defaultGroup?: string | undefined;
  dispatch: AppDispatch;
}
interface UpdaterState {
  kcAttachmentData: FeedAttachment[];
  temporaryData: FeedAttachment[];
  isUploadComplete: boolean;
  shareGroup: GroupSelectionValue;
  markdownValue: string;
  editorExpanded: boolean;
}
class Updater extends React.Component<UpdaterProps, UpdaterState> {
  declare postBtn: HTMLInputElement | null | undefined;
  declare faceBtn: HTMLAnchorElement | null | undefined;
  declare linkBtn: HTMLInputElement | null | undefined;

  declare MyUpdater: typeof MyUpdater | null;
  declare markdownEditor: PostMarkdownEditorHandle | null | undefined;
  declare uploadFilesRef: Pick<UploadFiles, 'addFiles'> | null | undefined;

  static override propTypes = {
    defaultGroup: PropTypes.string,
    projectId: PropTypes.string,
  };

  constructor(props: UpdaterProps) {
    super(props);
    this.MyUpdater = null;

    this.state = {
      kcAttachmentData: [],
      temporaryData: [],
      isUploadComplete: true,
      shareGroup: {},
      markdownValue: '',
      editorExpanded: false,
    };
  }

  syncMarkdownToTextarea = (markdownValue: string) => {
    const textarea = document.querySelector<MentionsInputElement>('textarea#textarea_Updater');
    if (!textarea) return;
    textarea.value = toSyntaxMessage(markdownValue);
    textarea.classList.remove('textTertiary');
  };

  handleEditorUploadFiles = (files: File[]) => {
    if (!files || !files.length) return;
    this.handleOpen([]);
    this.uploadFilesRef?.addFiles(files);
  };

  handleEditorFocus = () => {
    if (!this.state.editorExpanded) this.setState({ editorExpanded: true });
    $('#myupdaterOP').slideDown(function (this: HTMLElement) {
      $(this).attr('style', 'display: block');
    });
  };

  storeDraft = (markdownValue: string) => {
    const textarea = document.querySelector<MentionsInputElement>('textarea#textarea_Updater');
    if (!textarea || !_.isFunction(textarea.store)) return;
    if (!_.trim(markdownValue)) { textarea.clearStore?.(); return; }
    textarea.store({ text: markdownValue, messageText: toSyntaxMessage(markdownValue), mentionsCollection: [], markdownValue });
  };

  handleRestoreDraft = (draft?: MentionDraftData) => {
    const markdownValue = getDraftMarkdown(draft);
    const textarea = document.querySelector<MentionsInputElement>('textarea#textarea_Updater');
    if (!this._isMounted) return;
    textarea?.reset?.();
    this.syncMarkdownToTextarea(markdownValue);
    this.setState({ markdownValue });
  };

  handleMarkdownChange = (markdownValue: string) => {
    this.syncMarkdownToTextarea(markdownValue);
    this.storeDraft(markdownValue);
  };

  handleCollapse = () => {
    if (this._isMounted && this.state.editorExpanded) this.setState({ editorExpanded: false });
  };

  clearFilesData = () => {
    this.setState({
      kcAttachmentData: [],
      temporaryData: [],
      isUploadComplete: true,
    });
  };

  _isMounted = false;

  override componentDidMount() {
    this._isMounted = true;
    const comp = this;
    $('.myUpdateItem_Content a').each(function (this: HTMLElement) {
      if ($(this).data('targetdiv')) {
        $(this).attr('targetdiv', $(this).data('targetdiv'));
      }
    });
    this.MyUpdater = MyUpdater;
    MyUpdater.Init({
      clearFilesData: () => {
        this.clearFilesData();
      },
      projectId: comp.props.projectId,
      group: { groupId: comp.props.groupId, isJoin: true },
      onRestoreDraft: this.handleRestoreDraft,
      onCollapse: this.handleCollapse,
    });
    this.initEmotion();
    $('#hidden_UpdaterType').val('0');
  }

  override shouldComponentUpdate(nextProps: UpdaterProps, nextState: UpdaterState) {
    if (
      nextState.temporaryData.length !== this.state.temporaryData.length ||
      nextState.kcAttachmentData.length !== this.state.kcAttachmentData.length ||
      nextState.shareGroup !== this.state.shareGroup ||
      nextState.markdownValue !== this.state.markdownValue ||
      nextState.editorExpanded !== this.state.editorExpanded
    ) {
      return true;
    }

    if (nextProps.groupId !== this.props.groupId || nextProps.projectId !== this.props.projectId) {
      this.MyUpdater = MyUpdater;
      MyUpdater.Init({
        clearFilesData: this.clearFilesData.bind(this),
        projectId: nextProps.projectId,
        group: { groupId: nextProps.groupId },
        onRestoreDraft: this.handleRestoreDraft,
        onCollapse: this.handleCollapse,
      });
    }

    return false;
  }

  override componentWillUnmount() {
    this._isMounted = false;
  }

  post = () => {
    const { shareGroup = {} } = this.state;

    if (!this.state.isUploadComplete) {
      alert(_l('文件上传中，请稍等'), 3);
      return;
    }

    const addPost = (postItem: FeedPost) => this.props.dispatch(addSuccess(postItem));
    const resultData = {
      attachmentData: this.state.temporaryData,
      kcAttachmentData: this.state.kcAttachmentData,
      isUploadComplete: this.state.isUploadComplete,
      scope:
        (shareGroup.shareGroupIds || []).length ||
        (shareGroup.shareProjectIds || []).length ||
        (shareGroup.radioProjectIds || []).length ||
        shareGroup.isMe
          ? _.pick(shareGroup, ['radioProjectIds', 'shareGroupIds', 'shareProjectIds'])
          : undefined,
    };

    if (!this._isMounted) {
      return;
    }

    MyUpdater.PostUpdater(resultData, this.postBtn, (result: { post: FeedPost }) => {
      addPost(result.post);
      this.setState({
        kcAttachmentData: [],
        temporaryData: [],
        isUploadComplete: true,
        shareGroup: {},
        markdownValue: '',
      });
      this.markdownEditor?.setValue('');
      $('body').click(); // 发布器收起
    });
  };

  initEmotion = () => {
    // Existing picker uses (name, src, text); an empty target lets the editor own insertion.
    Reflect.construct(Emotion, [this.faceBtn, {
      input: '', placement: 'right bottom', mdBear: false, relatedLeftSpace: 22,
      onSelect: (name?: string, _src?: string | null, text?: string) => this.markdownEditor?.insertText(text || name || ''),
    }]);
  };

  viewLink = () => {
    if (!this._isMounted) {
      return;
    }

    MyUpdater.ViewLink(this.linkBtn);
  };

  handleMouseover = () => {
    $(this.faceBtn ?? []).addClass('icon-smilingFace');
  };

  handleMouseout = () => {
    $(this.faceBtn ?? []).removeClass('icon-smilingFace');
  };

  textareaFocus = () => {
    $('#textarea_Updater').focus();
  };

  handleOpen: (files?: readonly unknown[]) => void = () => {
    const $Attachment_updater = $('[targetdiv="#Attachment_updater"]');

    if (!$Attachment_updater.hasClass('colorPrimary')) {
      $Attachment_updater.click();
    }
  };

  handleUploadComplete = (bool: boolean) => {
    this.setState({
      isUploadComplete: bool,
    });
    $('#hidden_UpdaterType').val('9');
    const value = $('#textarea_Updater').val();

    if (
      bool &&
      (!value || value == _l('知会工作是一种美德') + '...' || value == _l('上传附件...')) &&
      (this.state.temporaryData.length || this.state.kcAttachmentData.length)
    ) {
      $('#textarea_Updater').val(
        this.state.temporaryData.length
          ? this.state.temporaryData[0]!.originalFileName ?? ''
          : this.state.kcAttachmentData[0]!.originalFileName ?? '',
      );
      $('#textarea_Updater').focus();
    }
  };

  handleSelectGroup = (value: GroupSelectionValue) => this.setState({ shareGroup: value });

  override render() {
    const { shareGroup } = this.state;

    return (
      <div className="card updaterCard">
        <input type="hidden" id="hidden_UpdaterType" />
        <input type="hidden" id="Hidden_FromStorage" value="0" />
        <div>
          <div className="myUpdateItem borderColorPrimary">
            <div className="myUpdateItem_Content" id="myUpdateItem_Content" style={{ position: 'relative' }}>
              <div id="msgContainer" className="msgContainer">
                <div style={{ display: 'none' }}>
                  <textarea id="textarea_Updater" style={{ height: '24px' }} className="TextArea textTertiary Block" />
                </div>
                <PostMarkdownEditor
                  ref={editor => { this.markdownEditor = editor; }}
                  value={this.state.markdownValue}
                  placeholder={_l('知会工作是一种美德') + '...'}
                  minHeight={24} focusedMinHeight={80} expanded={this.state.editorExpanded}
                  projectId={this.props.projectId}
                  onChange={this.handleMarkdownChange} onFocus={this.handleEditorFocus} onBlur={this.storeDraft}
                  onUploadFiles={this.handleEditorUploadFiles} onSubmit={this.post}
                />
              </div>
              <div className="Hidden" id="myupdaterOP">
                <div className="faceArea">
                  <div className="msgExpandDiv" style={{ marginRight: '-4px' }}>
                    <a
                      className="faceBtn icon-smile"
                      ref={faceBtn => {
                        this.faceBtn = faceBtn;
                      }}
                      onMouseOver={this.handleMouseover}
                      onMouseOut={this.handleMouseout}
                    />
                    <div className="Clear" />
                  </div>
                </div>

                <div className="Relative">
                  <div className="Absolute Hidden" id="updateCloseContainer" style={{ right: '0px', top: '15px' }}>
                    <Tooltip title={_l('关闭')}>
                      <span className="update_close bgColorPrimary" style={{ margin: '5px' }}>
                        <Icon icon="delete" className="colorPrimary" />
                      </span>
                    </Tooltip>
                  </div>

                  <div className="myUpdateType mTop12">
                    <Tooltip title={_l('添加附件')}>
                      <span className="inlineBlock mRight20">
                        <a className="icon-attachment Font18 NoUnderLine" data-targetdiv="#Attachment_updater" />
                      </span>
                    </Tooltip>
                    <Tooltip title={_l('链接')}>
                      <span className="inlineBlock mRight20">
                        <a className="icon-link Font18 NoUnderLine" data-targetdiv="#Link_updater" />
                      </span>
                    </Tooltip>
                    <Tooltip title={_l('投票')}>
                      <span className="inlineBlock">
                        <a className="icon-votenobg Font18 NoUnderLine" data-targetdiv="#Vote_updater" />
                      </span>
                    </Tooltip>
                  </div>

                  <div id="Attachment_updater" className="middleContent mBottom5 Hidden">
                    <UploadFiles
                      manualRef={(instance: UploadFiles | null) => { this.uploadFilesRef = instance; }}
                      dropPasteElement="myUpdateItem_Content"
                      onDropPasting={() => {
                        this.textareaFocus();
                        this.handleOpen([]);
                      }}
                      arrowLeft={4}
                      temporaryData={this.state.temporaryData}
                      kcAttachmentData={this.state.kcAttachmentData}
                      onTemporaryDataUpdate={(result: FeedAttachment[]) => {
                        (this.handleOpen(result), this.setState({ temporaryData: result }));
                      }}
                      onKcAttachmentDataUpdate={(result: FeedAttachment[]) => {
                        this.setState({ kcAttachmentData: result });
                      }}
                      onUploadComplete={(bool: boolean) => {
                        this.handleUploadComplete(bool);
                      }}
                    />
                    <div className={cx('addAttachmentToKc mTop10', { Hidden: !this.state.temporaryData.length })}>
                      <input id="addAttachmentToKcToggle" type="checkbox" />
                      <span id="addAttachmentToKcLink" className="colorPrimary Hand">
                        {_l('本地文件存入知识中心')}
                      </span>
                    </div>
                    <hr
                      className={cx('updaterAttachmentSplitter borderColorPrimaryDark', {
                        Hidden: !(this.state.temporaryData.length || this.state.kcAttachmentData.length),
                      })}
                    />
                    <div
                      id="Div_JoinKnowledge"
                      className={cx('mLeft0 mAll5 Left', {
                        Hidden: !(this.state.temporaryData.length || this.state.kcAttachmentData.length),
                      })}
                      style={{ width: '200px' }}
                    >
                      <input type="text" className="Hidden" id="txtKnowledge" style={{ width: '370px', opacity: 0 }} />
                    </div>
                  </div>

                  {/* 链接*/}
                  <div id="Link_updater" className="middleContent Hidden">
                    <div className="arrowUpOuter" style={{ left: '40px' }}>
                      <div className="arrowUpInner" />
                    </div>
                    <div className="updaterDialog_Main" style={{ minHeight: '35px' }}>
                      <div id="uploadLink_Step1" className="upload_Step1">
                        <div className="visualDocTextBox">
                          <div className="Left">
                            <input type="text" id="text_LinkUrl" className="TextBox linkTextBox" />
                          </div>
                          <div className="Right linkBtnArea">
                            <input
                              name="updaterUpdater"
                              type="button"
                              className="btnBootstrap btnBootstrap-primary btnBootstrap-small linkBtn"
                              ref={linkBtn => {
                                this.linkBtn = linkBtn;
                              }}
                              onClick={this.viewLink}
                              defaultValue={_l('预览')}
                            />
                          </div>
                          <div className="clear" />
                        </div>
                        <div className="updaterLinkView uploadLinkContent" />
                      </div>
                    </div>
                  </div>

                  {/* 投票*/}
                  <div id="Vote_updater" className="middleContent Hidden" />

                  <div className="Right mTop5 updaterBottomRightCon">
                    <div className="Right" style={{ boxSizing: 'border-box', marginTop: '2px' }}>
                      <input
                        id="button_Share"
                        type="button"
                        className="TxtMiddle btnBootstrap btnBootstrap-primary btnBootstrap-small"
                        style={{ padding: '2px 15px' }}
                        ref={postBtn => {
                          this.postBtn = postBtn;
                        }}
                        onClick={this.post}
                        value={_l('分享')}
                      />
                    </div>
                    <div className="Right">
                      <SelectGroupTrigger value={shareGroup} onChange={this.handleSelectGroup} />
                    </div>
                  </div>
                  <div className="Clear" />
                </div>
              </div>
            </div>
          </div>
          <div className="Clear" />
        </div>
      </div>
    );
  }
}

export default connect((state: RootState) => {
  const { projectId, groupId } = state.post.options;
  return { projectId, groupId };
})(Updater);
