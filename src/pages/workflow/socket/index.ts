import sha1 from 'crypto-js/sha1';
import _ from 'lodash';
import { mdNotification } from 'ming-ui/functions';
import homeAppAjax from 'src/api/homeApp';
import sheetAjax from 'src/api/worksheet';
import { emitter } from 'src/utils/common';
import { equalToLocalPushUniqueId, pathCompletion } from 'src/utils/common';
import { PUSH_TYPE } from '../WorkflowSettings/enum';
import { playPromptSound } from './promptSound';

const getWorksheetInfo = async (worksheetId: string): Promise<ApiPayload | ''> => {
  const result = await sheetAjax.getWorksheetInfo({ worksheetId });
  return result.resultCode === 1 ? result : '';
};

const handleRecordOpenError = (error: unknown) => {
  console.error('Failed to open record from workflow notification', error);
  alert(_l('打开记录失败，请重试'), 2);
};

const getAppSimpleInfo = (workSheetId: any) => {
  return new Promise<ApiPayload>(resolve => {
    homeAppAjax.getAppSimpleInfo({ workSheetId }, { silent: true }).then(result => {
      resolve(result);
    });
  });
};

const playAudio = (audioSrc: any) => {
  // 创建音频对象，如果尚未创建
  if (!window.workflowAudioPlayer) {
    const audio = document.createElement('audio');
    window.workflowAudioPlayer = audio;

    // 监听音频播放结束事件
    window.workflowAudioPlayer.addEventListener('ended', () => {
      // 播放下一个音频
      if ((window as typeof window & { audioQueue?: string[] }).audioQueue?.length! > 0) {
        const nextAudio = (window as typeof window & { audioQueue?: string[] }).audioQueue!.shift();

        window.workflowAudioPlayer!.src = nextAudio!;
        window.workflowAudioPlayer!.play();
      }
    });
  }

  // 如果没有正在播放，就直接播放
  if (!window.workflowAudioPlayer!.src || window.workflowAudioPlayer.paused) {
    window.workflowAudioPlayer!.src = audioSrc;
    window.workflowAudioPlayer!.play();
  } else {
    // 正在播放，则将新的音频源添加到队列
    if (!(window as typeof window & { audioQueue?: string[] }).audioQueue) {
      (window as typeof window & { audioQueue?: string[] }).audioQueue = []; // 初始化队列
    }

    (window as typeof window & { audioQueue?: string[] }).audioQueue!.push(audioSrc); // 将新音频加入队列
  }
};

export default () => {
  if (!window.IM) return;

  md.global.Config.pushUniqueId = (+new Date()).toString();

  IM.socket.on('workflow_push', (result: any) => {
    const pushType = parseInt(Object.keys(result)[0]!);
    const {
      pushUniqueId,
      content,
      promptType,
      duration,
      title,
      buttons = [],
      promptSound,
      accountId,
    } = result[pushType];

    const actionFun = (data: any, pushType: any) => {
      const { appId: worksheetId, content, rowId, viewId, openMode, code } = data;

      if (pushType === PUSH_TYPE.ALERT) {
        alert({
          msg: content,
          type: promptType,
          duration: duration * 1000,
        });
      }

      if (pushType === PUSH_TYPE.CREATE) {
        if (code === 20037) {
          alert(_l('草稿数量已经达到10条'), 2);
          return;
        }

        if (rowId) {
          getWorksheetInfo(worksheetId)
            .then(async data => {
              const { openWorkflowPushRecordModal } = await import('./openWorkflowPushRecordModal');
              return openWorkflowPushRecordModal({
                worksheetId,
                recordId: rowId,
                from: 21,
                worksheetInfo: data,
                allowAdd: data.allowAdd,
                // 草稿点击“提交”转为正式记录后，将记录加为当前表的最新记录
                addNewRecord: record => {
                  emitter.emit('ADD_RECORD_TO_SHEETVIEW', { worksheetId, record });
                },
              });
            })
            .catch(handleRecordOpenError);
        } else {
          const openNewRecord = async () => {
            const { openWorkflowPushRecordModal } = await import('./openWorkflowPushRecordModal');
            return openWorkflowPushRecordModal({
              create: true,
              worksheetId,
              onAdd: data => {
                alert(data ? _l('添加成功') : _l('添加失败'));
                if (data) {
                  emitter.emit('ADD_RECORD_TO_SHEETVIEW', { worksheetId, record: data });
                }
              },
            });
          };
          openNewRecord().catch(handleRecordOpenError);
        }
      }

      if (pushType === PUSH_TYPE.DETAIL) {
        getWorksheetInfo(worksheetId)
          .then(async ({ appId }) => {
            if (!appId) return;
            if (openMode === 2) {
              window.open(pathCompletion(`/app/${appId}/${worksheetId}/${viewId || 'undefined'}/row/${rowId}`));
            } else {
              // 已经打开记录的直接刷新
              if ($(`.recordInfoCon[data-record-id="${rowId}"][data-view-id="${viewId}"]`).length) {
                emitter.emit('RELOAD_RECORD_INFO', {
                  worksheetId,
                  recordId: rowId,
                  closeWhenNotViewData: true,
                });
              } else {
                const { openWorkflowPushRecordModal } = await import('./openWorkflowPushRecordModal');
                return openWorkflowPushRecordModal({
                  appId,
                  worksheetId,
                  recordId: rowId,
                  viewId,
                });
              }
            }
          })
          .catch(handleRecordOpenError);
      }

      if (_.includes([PUSH_TYPE.VIEW, PUSH_TYPE.PAGE], pushType)) {
        getAppSimpleInfo(worksheetId).then(({ appId, appSectionId }) => {
          if (appId && appSectionId) {
            const url = pathCompletion(`/app/${appId}/${appSectionId}/${worksheetId}/${viewId}`);

            if (openMode === 1) {
              location.href = url;
            } else {
              window.open(url);
            }
          }
        });
      }

      if (pushType === PUSH_TYPE.LINK) {
        if (openMode === 1) {
          location.href = content;
        } else if (openMode === 2) {
          window.open(content);
        } else {
          const iTop = (window.screen.availHeight - 660) / 2; // 获得窗口的垂直位置;
          const iLeft = (window.screen.availWidth - 800) / 2; // 获得窗口的水平位置;
          const options = `width=${data.windowSize?.width || 800},height=${data.windowSize?.height || 600},toolbar=no,menubar=no,location=no,status=no,top=${iTop},left=${iLeft}`;

          window.open(content, '_blank', options);
        }
      }

      if (pushType === PUSH_TYPE.AUDIO) {
        playPromptSound(promptSound, playAudio);
      }
    };

    if (
      !equalToLocalPushUniqueId(pushUniqueId) &&
      !(window.isNewTab!() && (pushType === PUSH_TYPE.AUDIO || accountId))
    ) {
      return;
    }

    if (pushType === PUSH_TYPE.NOTIFICATION) {
      const functionName: Record<number, keyof typeof mdNotification> = { 1: 'success', 2: 'error', 3: 'warning', 4: 'info' };

      mdNotification[functionName[promptType]!]({
        key: sha1(JSON.stringify(result[pushType])).toString(),
        title,
        description: content,
        duration: duration || null,
        btnList: buttons.map((item: any) => {
          return {
            text: item.name,
            onClick: () => {
              actionFun(item, item.pushType);
            },
          };
        }),
      });
    } else {
      actionFun(result[pushType], pushType);
    }
  });
  IM.socket.on('workflow_chatbot', (result: any) => {
    const { chatbotId, conversationId, title } = result;
    emitter.emit('CHATBOT_SOCKET_UPDATE_CONVERSATION', { chatbotId, conversationId, title });
  });
};
