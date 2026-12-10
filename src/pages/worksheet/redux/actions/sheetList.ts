import update from 'immutability-helper';
import { pick } from 'lodash';
import _ from 'lodash';
import appManagementApi from 'src/api/appManagement';
import homeAppApi from 'src/api/homeApp';
import sheetApi from 'src/api/worksheet';
import processApi from 'src/pages/workflow/api/process';
import { updateAppPkgData, updateIsCharge } from 'worksheet/redux/actions';
import { updateEditPageVisible, updatePageInfo } from 'src/pages/customPage/redux/action';
import { DEFAULT_APP_ICON_COLOR } from 'src/pages/PageHeader/AppPkgHeader/AppDetail';
import { getAppSectionData } from 'src/pages/PageHeader/AppPkgHeader/LeftAppGroup';
import { updateAppGroup } from 'src/pages/PageHeader/redux/action';
import { getCustomWidgetUri } from 'src/pages/worksheet/constants/common';
import { updateWorksheetInfo } from 'src/pages/worksheet/redux/actions/index';
import { canEditApp } from 'src/pages/worksheet/redux/actions/util';
import store from 'src/redux/configureStore';
import type { AppDispatch, GetState } from 'src/redux/types';
import { navigateTo } from 'src/router/navigateTo';
import { isLeftAppNavigation } from 'src/utils/appNavigation';
import { emitter } from 'src/utils/common';
import { moveSheetCache } from 'src/utils/worksheet';
import { getSheetListFirstId } from 'src/utils/worksheet';

export const formatLeftSectionDetail = data => {
  return data.workSheetInfo.map(s => {
    const result = { ...s };

    if (s.type === 2) {
      const { workSheetInfo = [], appSectionId } = _.find(data.childSections, { appSectionId: s.workSheetId }) || {};
      // 原来这里是 `item.parentGroupId = appSectionId; return item;` —— 就地改。
      // 而 item 就是 redux 里 appPkg.appGroups[i].childSections[j].workSheetInfo[k]：
      // getAllAppSectionDetail 先 dispatch(updateAppGroup(filterSections)) 把这批对象放进了
      // store，紧接着才对同一批对象调本函数。redux 3 的 createStore 默默容忍，迁到 RTK
      // configureStore 之后默认带 immutableStateInvariantMiddleware，而它是【抛错】不是警告：
      //   A state mutation was detected between dispatches, in the path
      //   'appPkg.appGroups.2.childSections.0.workSheetInfo.0.parentGroupId'
      // 错误从下一次 dispatch 抛出来，正好把 getAllAppSectionDetail 的 .then 打断在
      // callBack() 之前 —— 那个 callBack 就是 LeftAppGroup 的 setLoading(false)。
      // 于是左侧栏永远停在骨架屏，页面其余部分照常渲染、也不进 ErrorBoundary，
      // 只在控制台留一条 Uncaught (in promise)，很难联想到是「渲染期改了 store」。
      // 上面 `const result = { ...s }` 本来就是不改原对象的写法，这层 map 漏了而已。
      // 改成复制：下游（MoreOperation / Drag / selectIconDialog / ExternalLink）读的都是
      // sheetList 这一份里的 parentGroupId，没有任何地方从 appPkg.appGroups 回读它。
      result.items = workSheetInfo.map(item => ({ ...item, parentGroupId: appSectionId }));
    }

    return result;
  });
};

let getAppSectionDetailRequest: ApiResultOf<HapApi.MD.Entity.Apk.AppSectionDomainModel> | undefined;

export function getSheetList(args) {
  return function (dispatch: AppDispatch) {
    dispatch({ type: 'SHEET_LIST_UPDATE_LOADING', loading: true });
    dispatch({ type: 'SHEET_LIST', data: [] });
    if (getAppSectionDetailRequest) {
      try {
        getAppSectionDetailRequest.abort();
      } catch (err) {
        console.log(err);
      }
    }

    getAppSectionDetailRequest = homeAppApi.getAppSectionDetail(args);
    getAppSectionDetailRequest.then(data => {
      if (_.isEmpty(data)) {
        dispatch({ type: 'WORKSHEET_APP_SECTION_FAILURE' });
        return;
      }

      const list = formatLeftSectionDetail(data);

      if (data.workSheetInfo.length) {
        dispatch({
          type: 'SHEET_LIST',
          data: list,
        });
      }

      const { currentPcNaviStyle } = store.getState().appPkg;

      if (isLeftAppNavigation(currentPcNaviStyle)) {
        const { appSectionDetail } = store.getState().sheetList;
        const { appSectionId } = data;
        const res = appSectionDetail.map(data => {
          if (data.workSheetId === appSectionId) {
            return {
              ...data,
              items: list,
            };
          } else {
            return data;
          }
        });
        store.dispatch(updateALLSheetList(res));
      }

      dispatch({ type: 'SHEET_LIST_UPDATE_LOADING', loading: false });
    });
  };
}

export function refreshSheetList() {
  return function (dispatch: AppDispatch, getState: GetState) {
    const { appId, groupId } = getState().sheet.base;
    homeAppApi
      .getAppSectionDetail({
        appId,
        appSectionId: groupId,
      })
      .then(data => {
        if (data.workSheetInfo.length) {
          dispatch({
            type: 'SHEET_LIST',
            data: formatLeftSectionDetail(data),
          });
        }
      });
  };
}

/** caller：LeftAppGroup/index.tsx:461 `getAllAppSectionDetail(appId, () => {…})`，回调零参。 */
export function getAllAppSectionDetail(appId: string, callBack: () => void) {
  return function (dispatch: AppDispatch) {
    homeAppApi
      .getApp({
        appId,
        getSection: true,
      })
      .then(result => {
        emitter.emit('UPDATE_GLOBAL_STORE', 'appInfo', result);
        const { permissionType, isLock, sections = [] } = result;
        const isCharge = canEditApp(permissionType, isLock);
        const filterSections = isCharge
          ? sections
          : sections
              .map(item => {
                return {
                  ...item,
                  workSheetInfo: item.workSheetInfo.filter(o => [1, 4].includes(o.status) && !o.navigateHide),
                };
              })
              .filter(o => o.workSheetInfo && o.workSheetInfo.length > 0);
        dispatch(updateIsCharge(isCharge));
        dispatch(updateAppGroup(filterSections));
        dispatch(updateAppPkgData({ appRoleType: permissionType, isLock }));
        dispatch(
          updateALLSheetList(
            filterSections.map(data => {
              return {
                ...data,
                workSheetId: data.appSectionId,
                workSheetName: data.name,
                type: 2,
                layerIndex: 0,
                items: formatLeftSectionDetail(data),
              };
            }),
          ),
        );
        dispatch(updateSheetListLoading(false));
        callBack && callBack();
      });
  };
}

export function updateSheetListAppItem(id, args) {
  return function (dispatch: AppDispatch, getState: GetState) {
    const { data } = getState().sheetList;

    const update = list => {
      return list.map(item => {
        if (item.workSheetId === id) {
          return {
            ...item,
            ...args,
          };
        } else {
          return {
            ...item,
            items: update(item.items || []),
          };
        }
      });
    };

    const list = update(data);
    dispatch({ type: 'SHEET_LIST', data: list });
  };
}

export function updateSheetList(data) {
  return { type: 'SHEET_LIST', data };
}

export function updateALLSheetList(data) {
  return { type: 'SHEET_ALL_LIST', data };
}

export function addFirstAppSection() {
  return function (dispatch: AppDispatch, getState: GetState) {
    const { appPkg, sheetList } = getState();
    const appSectionDetail = sheetList.appSectionDetail.map(data => {
      return {
        ...data,
        items: getAppSectionData(data.workSheetId),
      };
    });
    const name = _l('未命名分组');

    if (appSectionDetail.length === 1 && _.isEmpty(appSectionDetail[0].name)) {
      dispatch(updateALLSheetList(appSectionDetail.map(data => Object.assign(data, { edit: true, name }))));
      return;
    }

    homeAppApi
      .addAppSection({
        appId: appPkg.id,
        name,
      })
      .then(result => {
        if (result.data) {
          const res = appSectionDetail.concat({
            name,
            workSheetId: result.data,
            edit: true,
            items: [],
          });
          dispatch(updateALLSheetList(res));
        }
      });
  };
}

export function clearSheetList() {
  return { type: 'SHEET_LIST', data: [] };
}

export function updateSheetIconColor(iconColor) {
  return function (dispatch: AppDispatch, getState: GetState) {
    const { data } = getState().sheetList;
    const newSheetList = data.map(item => {
      item.iconColor = iconColor;
      return item;
    });
    dispatch({ type: 'SHEET_LIST', data: newSheetList });
  };
}

/** caller：WorkSheetLeft.tsx:162 `updateSheetListIsUnfold(!isUnfold)`。 */
export function updateSheetListIsUnfold(visible: boolean) {
  return function (dispatch: AppDispatch) {
    if (visible) {
      dispatch({ type: 'SHEET_LIST_UPDATE_IS_UNFOLD', isUnfold: true });
    } else {
      dispatch({ type: 'SHEET_LIST_UPDATE_IS_UNFOLD', isUnfold: false });
    }
  };
}

export function updateAppItemInfo(_id, type, name: string) {
  return function (dispatch: AppDispatch) {
    if (type) {
      dispatch(updatePageInfo({ pageName: name }));
    } else {
      dispatch(updateWorksheetInfo({ name }));
    }
  };
}

export function copySheet(baseArgs, iconArgs) {
  return function (dispatch: AppDispatch, getState: GetState) {
    const { projectId } = store.getState().appPkg;
    const args = {
      ...baseArgs,
      chargeId: md.global.Account.accountId,
      projectId,
      isCopyBtnName: true,
      isCopyDesc: true,
      isCopyMember: true,
      isCopyAdmin: true,
      type: 0,
    };
    const { parentGroupId } = iconArgs;

    if (parentGroupId) {
      args.appSectionId = parentGroupId;
      delete iconArgs.parentGroupId;
    }

    sheetApi.copyWorksheet(args).then(data => {
      if (data) {
        alert(_l('复制成功'));
        const item = {
          workSheetId: data,
          workSheetName: args.name,
          type: 0,
          status: 1,
          ...iconArgs,
        };
        const sheetList = getState().sheetList.data;

        if (parentGroupId) {
          item.parentGroupId = parentGroupId;
          dispatch({
            type: 'ADD_LEFT_SUB_ITEM',
            data: {
              id: parentGroupId,
              data: item,
            },
          });
        } else {
          dispatch({
            type: 'SHEET_LIST',
            data: update(sheetList, { $push: [item] }),
          });
        }
      } else {
        alert(_l('复制失败'), 2);
      }
    });
  };
}

export function moveSheet(ages) {
  return function (dispatch: AppDispatch, getState: GetState) {
    const { data: sheetList } = getState().sheetList;
    const { sourceAppId, sourceAppSectionId, ResultAppSectionId } = ages;
    const appItem = ages.workSheetsInfo[0];
    const { workSheetId, parentGroupId } = appItem;
    let newSheetList = null;
    let groupChildren = [];

    if (parentGroupId) {
      ages.sourceAppSectionId = parentGroupId;
      newSheetList = sheetList.map(item => {
        if (item.workSheetId === parentGroupId) {
          item.items = item.items.filter(item => item.workSheetId !== workSheetId);
        }

        return item;
      });
    } else {
      groupChildren = _.get(_.find(sheetList, { workSheetId }), 'items') || [];
      newSheetList = sheetList.filter(item => item.workSheetId !== workSheetId);
    }

    appManagementApi.removeWorkSheetAscription(ages).then(result => {
      if (result) {
        const { sheet, appPkg } = store.getState();
        const { appId, worksheetId: currentSheetId, groupId } = sheet.base;
        const resultAppSection = _.find(newSheetList, { workSheetId: ResultAppSectionId });

        if (resultAppSection) {
          appItem.parentGroupId = resultAppSection.workSheetId;
          resultAppSection.items = resultAppSection.items.concat(appItem);
        }

        if (groupId === ResultAppSectionId) {
          appItem.parentGroupId = undefined;
          newSheetList.push(appItem);
        }

        dispatch({ type: 'SHEET_LIST', data: newSheetList });
        if (workSheetId === currentSheetId || _.find(groupChildren, { workSheetId: currentSheetId })) {
          if (newSheetList.length) {
            const id = getSheetListFirstId(newSheetList);
            navigateTo(`/app/${sourceAppId}/${sourceAppSectionId}/${id || ''}`);
          } else {
            navigateTo(`/app/${sourceAppId}/${sourceAppSectionId}`);
          }
        }

        if (!ResultAppSectionId || isLeftAppNavigation(appPkg.currentPcNaviStyle)) {
          window.updateAppGroups();
        }

        moveSheetCache(appId, sourceAppSectionId);
        alert(_l('移动成功'));
      } else {
        alert(_l('移动失败'), 2);
      }
    });
  };
}

export function deleteSheet({
  appId,
  groupId,
  worksheetId,
  projectId,
  type,
  parentGroupId,
}: {
  appId?: string;
  groupId?: string;
  worksheetId?: string;
  projectId?: string;
  [key: string]: any;
}) {
  return function (dispatch: AppDispatch, getState: GetState) {
    const { data: sheetList } = getState().sheetList;

    const deleteFun = function (data) {
      if (data) {
        let newSheetList = null;

        if (parentGroupId) {
          newSheetList = sheetList.map(item => {
            if (item.workSheetId === parentGroupId) {
              item.items = item.items.filter(item => item.workSheetId !== worksheetId);
            }

            return item;
          });
        } else {
          const items = type === 2 ? _.find(sheetList, { workSheetId: worksheetId }).items || [] : [];
          newSheetList = sheetList.filter(item => item.workSheetId !== worksheetId);
          newSheetList = newSheetList.concat(items.map(data => ({ ...data, parentGroupId: undefined })));
        }

        dispatch({ type: 'SHEET_LIST', data: newSheetList });
        const { worksheetId: currentSheetId } = store.getState().sheet.base;

        if (worksheetId === currentSheetId) {
          if (newSheetList.length) {
            const id = getSheetListFirstId(newSheetList);
            navigateTo(`/app/${appId}/${groupId}/${id || ''}`);
          } else {
            navigateTo(`/app/${appId}/${groupId}`);
          }
        }

        alert(_l('删除成功'));
      } else {
        alert(_l('操作失败，请稍后重试'), 2);
      }
    };

    if (type === 2) {
      homeAppApi
        .deleteAppSection({
          appId,
          appSectionId: worksheetId,
        })
        .then(data => {
          if (data.code === 1) {
            deleteFun(data);
          }
        });
    } else {
      appManagementApi
        .removeWorkSheetForApp({
          appId,
          projectId,
          type,
          isPermanentlyDelete: false,
          appSectionId: parentGroupId || groupId,
          workSheetId: worksheetId,
        })
        .then(data => {
          if (data) {
            moveSheetCache(appId, groupId);
            deleteFun(data);
          }
        });
    }
  };
}

export function sortSheetList(appId: string, appSectionId: string, sheetList) {
  return function (dispatch) {
    dispatch({ type: 'SHEET_LIST', data: sheetList });
    homeAppApi.updateSectionChildSort({
      appId,
      appSectionId,
      workSheetIds: sheetList.filter(_.identity).map(item => item.workSheetId),
    });
  };
}

export function addWorkSheet(args, cb) {
  return function (dispatch) {
    const { appId, appSectionId, firstGroupId, name, projectId, type } = args;
    appManagementApi
      .addWorkSheet(args)
      .then(result => {
        const { pageId, workSheetId, templateId, chatbotId } = result;

        if (type === 1 && pageId) {
          cb(result);
          const data = {
            workSheetName: args.name,
            workSheetId: pageId,
            navigateHide: false,
            status: 1,
            ...pick(args, ['icon', 'iconColor', 'iconUrl', 'type', 'configuration', 'urlTemplate', 'createType']),
          };

          if (firstGroupId) {
            data.parentGroupId = args.appSectionId;
            dispatch({
              type: 'ADD_LEFT_SUB_ITEM',
              data: {
                id: appSectionId,
                data,
              },
            });
          } else {
            dispatch({
              type: 'ADD_LEFT_ITEM',
              data: data,
            });
          }

          return;
        }

        if (type === 0) {
          if (workSheetId) {
            getCustomWidgetUri({
              sourceName: name,
              templateId,
              sourceId: workSheetId,
              projectId,
              appconfig: {
                appId,
                appSectionId: firstGroupId || appSectionId, // 二级分组创建应用项时，回跳还是用一级分组id
              },
            });
          } else {
            alert(_l('创建工作表失败'), 2);
            cb && cb(result);
          }
        }

        if (type === 3) {
          if (chatbotId) {
            const data = {
              workSheetName: args.name,
              workSheetId: chatbotId,
              navigateHide: false,
              status: 1,
              ...pick(args, ['icon', 'iconColor', 'iconUrl', 'type']),
            };
            sessionStorage.setItem(`chatbotNewCreate-${chatbotId}`, true);
            if (firstGroupId) {
              data.parentGroupId = args.appSectionId;
              dispatch({
                type: 'ADD_LEFT_SUB_ITEM',
                data: {
                  id: appSectionId,
                  data,
                },
              });
            } else {
              dispatch({
                type: 'ADD_LEFT_ITEM',
                data: data,
              });
            }

            cb && cb(result);
          } else {
            alert(_l('创建对话机器人失败'), 2);
            cb && cb(result);
          }
        }
      })
      .catch(() => {
        cb && cb();
      });
  };
}

export function addAppSection(args) {
  return function (dispatch) {
    const { appId, groupId } = args;
    const name = _l('未命名分组');
    const icon = '8_4_folder';
    const iconUrl = `${md.global.FileStoreConfig.pubHost}/customIcon/${icon}.svg`;
    homeAppApi
      .addAppSection({
        appId,
        name,
        icon,
        parentId: groupId,
        rootId: groupId,
      })
      .then(result => {
        if (result.data) {
          dispatch({
            type: 'ADD_LEFT_ITEM',
            data: {
              workSheetName: name,
              workSheetId: result.data,
              navigateHide: false,
              status: 1,
              type: 2,
              icon,
              iconUrl,
              items: [],
              edit: true,
            },
          });
        }
      });
  };
}

const iconMap: Record<string, string> = {
  worksheet: 'table',
  customPage: 'dashboard',
  chatbot: 'sys_17_6_reddit',
};
const enumTypeMap: Record<string, number> = {
  worksheet: 0,
  customPage: 1,
  chatbot: 3,
};

export function createAppItem(args) {
  return function (dispatch) {
    let { appId, firstGroupId, groupId, type, name, remark, configuration, urlTemplate, robotInfo } = args;

    if (md.global.Account.isPortal) {
      appId = md.global.Account.appId;
    }

    const { iconColor, projectId } = store.getState().appPkg;
    const enumType = enumTypeMap[type];
    const icon = iconMap[type];
    const iconUrl = `${md.global.FileStoreConfig.pubHost}/customIcon/${icon}.svg`;
    const createArgs = {
      appId,
      appSectionId: groupId,
      firstGroupId,
      name,
      remark,
      iconColor,
      projectId,
      icon,
      iconUrl,
      type: enumType,
      configuration,
      urlTemplate,
      createType: enumType === 1 ? (urlTemplate ? 1 : 0) : undefined,
      prompt: _.get(robotInfo, 'systemPrompt'),
    };

    const callBack = res => {
      const { pageId, chatbotId } = res || {};

      if (type === 'customPage' && pageId) {
        navigateTo(`/app/${appId}/${firstGroupId || groupId}/${pageId}`);
        store.dispatch(updatePageInfo({ pageName: name, pageId }));
        if (!urlTemplate) {
          store.dispatch(updateEditPageVisible(true));
        }
      }

      if (type === 'chatbot' && chatbotId) {
        if (robotInfo) {
          const { name, greeting, suggestedQuestions = [] } = robotInfo;
          processApi
            .saveChatbotConfig({
              chatbotId,
              name,
              welcomeText: greeting,
              presetQuestion: suggestedQuestions.join('\n'),
              uploadPermission: '11',
            })
            .then(() => {
              navigateTo(`/app/${appId}/${firstGroupId || groupId}/${chatbotId}`);
            });
        } else {
          navigateTo(`/app/${appId}/${firstGroupId || groupId}/${chatbotId}`);
        }
      }
    };

    dispatch(addWorkSheet(createArgs, callBack));
  };
}

// 复制自定义页面
export function copyCustomPage(para, externalLink) {
  return function (dispatch) {
    const { parentGroupId } = para;

    if (parentGroupId) {
      para.appSectionId = parentGroupId;
      delete para.parentGroupId;
    }

    appManagementApi.copyCustomPage(para).then(data => {
      if (data) {
        alert(_l('复制成功'));
        const item = {
          workSheetId: data,
          workSheetName: para.name,
          type: 1,
          status: 1,
          icon: para.icon || '1_0_home',
          iconColor: para.iconColor || DEFAULT_APP_ICON_COLOR,
          iconUrl: para.iconUrl,
          ...externalLink,
        };

        if (parentGroupId) {
          item.parentGroupId = parentGroupId;
          dispatch({
            type: 'ADD_LEFT_SUB_ITEM',
            data: {
              id: parentGroupId,
              data: item,
            },
          });
        } else {
          dispatch({
            type: 'ADD_LEFT_ITEM',
            data: item,
          });
        }
      } else {
        alert(_l('复制失败'), 2);
      }
    });
  };
}

// 复制对话机器人
export function copyChatBot(para) {
  return function (dispatch) {
    const { parentGroupId } = para;

    if (parentGroupId) {
      para.appSectionId = parentGroupId;
      delete para.parentGroupId;
    }

    appManagementApi.copyChatBot(para).then(data => {
      if (data) {
        alert(_l('复制成功'));
        const item = {
          workSheetId: data,
          workSheetName: para.name,
          type: 3,
          status: 1,
          icon: para.icon || 'sys_17_6_reddit',
          iconColor: para.iconColor || DEFAULT_APP_ICON_COLOR,
          iconUrl: para.iconUrl,
        };

        if (parentGroupId) {
          item.parentGroupId = parentGroupId;
          dispatch({
            type: 'ADD_LEFT_SUB_ITEM',
            data: {
              id: parentGroupId,
              data: item,
            },
          });
        } else {
          dispatch({
            type: 'ADD_LEFT_ITEM',
            data: item,
          });
        }
      } else {
        alert(_l('复制失败'), 2);
      }
    });
  };
}

export const updateSheetListLoading = (loading: boolean) => ({ type: 'SHEET_LIST_UPDATE_LOADING', loading });
