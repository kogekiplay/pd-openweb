import _ from 'lodash';
import type { FormControl } from 'src/utils/controlTypes';
import agentApi from 'src/api/agent';
import appManagementAjax from 'src/api/appManagement';
import worksheetAjax from 'src/api/worksheet';
import { genBotSessionId } from 'src/utils/agentSession';
import { getTranslateInfo } from 'src/utils/app';
import { replaceControlsTranslateInfo } from 'src/utils/translate';

type KnowledgeDispatch = { dispatch(action: { type: string; [key: string]: unknown }): void }['dispatch'];
interface SheetPlan {
  worksheetId?: string | undefined;
  fields?: FormControl[] | undefined;
}
interface KnowledgeScheme {
  id?: string | undefined;
  title?: string | undefined;
  description?: string | undefined;
  worksheetList?: SheetPlan[] | undefined;
}
interface RecommendedPlan {
  plan_name?: string | undefined;
  plan_description?: string | undefined;
  worksheets: {
    worksheet_id: string;
    worksheet_name?: string | undefined;
    include_discussion?: boolean | undefined;
    selected_fields?: { field_id: string; field_name: string }[] | undefined;
  }[];
}
interface StepsState {
  activeStep: { id: string };
  stepList: { id: string }[];
  selectedWorksheetList?: SheetPlan[] | undefined;
}
interface KnowledgePlanInput {
  appId?: string | undefined;
  allWorksheetList: SheetPlan[];
  isreload?: boolean | undefined;
}

export const setLoading = (dispatch: KnowledgeDispatch, loading: boolean) => {
  dispatch({ type: 'SET_LOADING', loading });
};

export const updateActiveSchemeId = (dispatch: KnowledgeDispatch, scheme: KnowledgeScheme) => {
  dispatch({ type: 'UPDATE_ACTIVE_SCHEME', scheme });
};

export const setBasicInfo = (dispatch: KnowledgeDispatch, { appId, projectId }: { appId?: string | null | undefined; projectId?: string | null | undefined }) => {
  dispatch({ type: 'SET_BASIC_INFO', appId, projectId });
};

export const setAllWorksheetList = (dispatch: KnowledgeDispatch, list: SheetPlan[]) => {
  dispatch({ type: 'SET_ALL_WORKSHEET_LIST', list });
};

export const setSelectedWorksheetList = (dispatch: KnowledgeDispatch, list: SheetPlan[] = []) => {
  dispatch({ type: 'SET_SELECTED_WORKSHEET_LIST', list });
};

export const addSelectedWorksheet = (dispatch: KnowledgeDispatch, sheet: SheetPlan) => {
  dispatch({ type: 'ADD_SELECTED_WORKSHEET', sheet });
};

export const removeSelectedWorksheet = (dispatch: KnowledgeDispatch, worksheetId: string) => {
  dispatch({ type: 'REMOVE_SELECTED_WORKSHEET', worksheetId });
};

export const resetSelectedWorksheetList = (dispatch: KnowledgeDispatch) => {
  dispatch({ type: 'RESET_SELECTED_WORKSHEET_LIST' });
};

export const goToNextStep = async (dispatch: KnowledgeDispatch, state: StepsState) => {
  const { activeStep, stepList, selectedWorksheetList } = state;

  const currentIndex = stepList.findIndex(step => step.id === activeStep.id);
  if (currentIndex === -1) return;

  const nextStep = stepList[currentIndex + 1];
  if (!nextStep) return; // 已经是最后一步

  if (!selectedWorksheetList?.length) {
    alert(_l('请选择工作表'), 3);
    return;
  }

  switch (activeStep.id) {
    case 'selectSheet':
      // 校验是否选择了工作表
      break;
    case 'configFields':
      const hasEmptyFields = selectedWorksheetList.some(item => !item.fields || item.fields.length === 0);

      if (hasEmptyFields) {
        alert(_l('请选择字段'), 3);
        return;
      }

      break;
    default:
      break;
  }

  // setLoading(dispatch, false);
  // 更新 activeStep
  dispatch({ type: 'UPDATE_ACTIVE_STEP', step: nextStep });
};

export const goToPrevStep = (dispatch: KnowledgeDispatch, state: StepsState) => {
  const { activeStep, stepList } = state;

  const currentIndex = stepList.findIndex(step => step.id === activeStep.id);
  if (currentIndex <= 0) return;

  const prevStep = stepList[currentIndex - 1];

  switch (activeStep.id) {
    case 'configFields':
      // dispatch({ type: 'RESET_FIELDS' });
      break;

    default:
      break;
  }

  dispatch({ type: 'UPDATE_ACTIVE_STEP', step: prevStep });
};

export const addSelectedField = (dispatch: KnowledgeDispatch, { worksheetId, control }: { worksheetId?: string | undefined; [key: string]: any }) => {
  if (!worksheetId || !control?.controlId) return;

  dispatch({
    type: 'ADD_SELECTED_FIELD',
    worksheetId,
    control,
  });
};

export const removeSelectedField = (dispatch: KnowledgeDispatch, { worksheetId, control }: { worksheetId?: string | undefined; [key: string]: any }) => {
  if (!worksheetId || !control?.controlId) return;

  dispatch({
    type: 'REMOVE_SELECTED_FIELD',
    worksheetId,
    control,
  });
};

export const setFilterConditions = (dispatch: KnowledgeDispatch, { worksheetId, filterConditions }: { worksheetId?: string | undefined; [key: string]: any }) => {
  if (!worksheetId) return;

  dispatch({
    type: 'SET_FILTER_CONDITIONS',
    worksheetId,
    filterConditions,
  });
};

export const setWorksheetEnhance = (dispatch: KnowledgeDispatch, { worksheetId }: { worksheetId?: string | undefined; [key: string]: any }) => {
  if (!worksheetId) return;

  dispatch({
    type: 'SET_WORKSHEET_PARSE_ENHANCED',
    worksheetId,
  });
};

export const setAttachmentParseEnhanced = (dispatch: KnowledgeDispatch, { worksheetId }: { worksheetId?: string | undefined; [key: string]: any }) => {
  if (!worksheetId) return;

  dispatch({
    type: 'SET_WORKSHEET_ATTACHMENT_PARSE_ENHANCED',
    worksheetId,
  });
};

export const setWorksheetDiscuss = (dispatch: KnowledgeDispatch, { worksheetId }: { worksheetId?: string | undefined; [key: string]: any }) => {
  if (!worksheetId) return;

  dispatch({
    type: 'SET_WORKSHEET_DISCUSSION_ENABLED',
    worksheetId,
  });
};

export const setKnowledgeName = (dispatch: KnowledgeDispatch, { name }: { name?: string | undefined; [key: string]: unknown }) => {
  dispatch({
    type: 'SET_KNOWLEDGE_NAME',
    name,
  });
};

export const setKnowledgeDesc = (dispatch: KnowledgeDispatch, { desc }: { desc?: string | undefined }) => {
  dispatch({
    type: 'SET_KNOWLEDGE_DESC',
    desc,
  });
};

export const generateKnowledgeBasePlan = async (dispatch: KnowledgeDispatch, { appId, allWorksheetList }: KnowledgePlanInput) => {
  if (md.global.SysSettings.hideAIBasicFun) {
    dispatch({ type: 'SET_AI_LOADING', loading: false });
    dispatch({ type: 'SET_KNOWLEDGE_RECOMMEND_SCHEMES', list: [] });
    return;
  }

  try {
    dispatch({ type: 'SET_AI_LOADING', loading: true });
    const appStructureInfo = await appManagementAjax.getAppStructureInfo({ appId });

    const params = {
      agentName: 'rag-plan-recommender',
      sessionId: genBotSessionId(),
      message: _l('开始'),
      context: {
        userLanguage: window.getCurrentLang() || 'zh-Hans',
        appStructure: JSON.stringify(appStructureInfo),
      },
    };
    const result = await agentApi.agentExecute(params);

    if (result) {
      const { recommended_plans = [] }: { recommended_plans?: RecommendedPlan[] } = result.data || {};
      const worksheetMap = allWorksheetList.reduce<Record<string, SheetPlan>>((acc, item) => {
        acc[item.worksheetId!] = item;
        return acc;
      }, {});
      const formattedList = recommended_plans
        .filter(item => item.worksheets?.length > 0)
        .map((item, index: number) => ({
          isInit: true,
          id: `recommend_${index}`,
          num: item.worksheets.length,
          title: item.plan_name,
          description: item.plan_description,
          worksheetList: item.worksheets.map(worksheet => ({
            ...(worksheetMap[worksheet.worksheet_id] || {
              worksheetId: worksheet.worksheet_id,
              worksheetName: getTranslateInfo(appId!, null, worksheet.worksheet_id).name || worksheet.worksheet_name,
              worksheet: {},
            }),
            discussionEnabled: worksheet.include_discussion,
            parseEnhanced: false,
            attachmentParseEnhanced: false,
            fields: worksheet.selected_fields?.map(field => ({
              controlId: field.field_id,
              controlName: field.field_name,
            })),
          })),
        }));
      dispatch({ type: 'SET_KNOWLEDGE_RECOMMEND_SCHEMES', list: formattedList });
    }
  } catch (error) {
    console.error(error);
  } finally {
    dispatch({ type: 'SET_AI_LOADING', loading: false });
  }
};

export const refreshKnowledgeBasePlan = async (dispatch: KnowledgeDispatch, { appId, allWorksheetList }: KnowledgePlanInput) => {
  try {
    generateKnowledgeBasePlan(dispatch, { appId, allWorksheetList, isreload: true });
  } catch (error) {
    console.error(error);
  }
};

export const improveKnowledgeBasePlan = async (dispatch: KnowledgeDispatch, { itemRecommend, appId }: { appId?: string | undefined; itemRecommend: KnowledgeScheme }) => {
  try {
    const { worksheetList } = itemRecommend as KnowledgeScheme & { worksheetList: SheetPlan[] };
    let targetRecommend = _.cloneDeep(itemRecommend);
    const promiseList = worksheetList.map(worksheet => {
      return worksheetAjax.getWorksheetInfo({
        appId,
        worksheetId: worksheet.worksheetId,
        getTemplate: true,
      });
    });
    Promise.all(promiseList).then(res => {
      const { worksheetList } = targetRecommend as KnowledgeScheme & { worksheetList: SheetPlan[] };
      targetRecommend.worksheetList = worksheetList.map((item, index: number) => ({
        ...item,
        fields: replaceControlsTranslateInfo(
          appId!,
          item.worksheetId!,
          item.fields!.map(control => res[index]!.template?.controls?.find(c => c.controlId === control.controlId)) as FormControl[],
        ),
      }));
      dispatch({ type: 'IMPROVE_KNOWLEDGE_RECOMMEND_SCHEMES', preload: targetRecommend });
      updateActiveSchemeId(dispatch, targetRecommend);
      setSelectedWorksheetList(dispatch, targetRecommend.worksheetList || []);
      setKnowledgeName(dispatch, { name: targetRecommend.title });
      setKnowledgeDesc(dispatch, { desc: targetRecommend.description });
    });
  } catch (error) {
    console.error(error);
  }
};

export const setWorksheetIsLoaded = (dispatch: KnowledgeDispatch, { loaded }: { loaded: boolean }) => {
  dispatch({ type: 'SET_WORKSHEET_IS_LOADED', loaded });
};
