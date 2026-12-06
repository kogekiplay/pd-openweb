import functionWrap from 'ming-ui/components/FunctionWrap';
import { ACTION_VALUE_ENUM } from '../config';
import ActivateTab from './actionTypes/ActivateTab';
import CreateRecord from './actionTypes/CreateRecord';
import IntegratedApi from './actionTypes/IntegratedApi';
import OpenLink from './actionTypes/OpenLink';
import OperationFlow from './actionTypes/OperationFlow ';
import PlayVoice from './actionTypes/PlayVoice';
import PromptError from './actionTypes/PromptError';
import PromptMessage from './actionTypes/PromptMessage';
import RefreshValue from './actionTypes/RefreshValue';
import SearchWorksheet from './actionTypes/SearchWorksheet';
import SetReadOnly from './actionTypes/SetReadOnly';
import SetValue from './actionTypes/SetValue';
import ShowOrHide from './actionTypes/ShowOrHide';

type ActionConfigProps = { actionData?: object | undefined } & Record<string, unknown>;

const CustomActionConfig = (props: ActionConfigProps) => {
  const { actionData = {} } = props;

  switch ((actionData as { actionType?: string | number }).actionType) {
    // 显示/隐藏
    case ACTION_VALUE_ENUM.SHOW:
    case ACTION_VALUE_ENUM.HIDE:
      return <ShowOrHide {...(props as import('react').ComponentProps<typeof ShowOrHide>)} />;
    // 只读/可编辑
    case ACTION_VALUE_ENUM.READONLY:
    case ACTION_VALUE_ENUM.EDIT:
      return <SetReadOnly {...(props as import('react').ComponentProps<typeof SetReadOnly>)} />;
    // 设置字段值
    case ACTION_VALUE_ENUM.SET_VALUE:
      return <SetValue {...props} />;
    // 刷新字段值
    case ACTION_VALUE_ENUM.REFRESH_VALUE:
      return <RefreshValue {...(props as import('react').ComponentProps<typeof RefreshValue>)} />;
    // 提示错误
    case ACTION_VALUE_ENUM.ERROR:
      return <PromptError {...props} />;
    // // 调用已集成api
    case ACTION_VALUE_ENUM.API:
      return <IntegratedApi {...props} />;
    // 提示消息
    case ACTION_VALUE_ENUM.MESSAGE:
      return <PromptMessage {...(props as import('react').ComponentProps<typeof PromptMessage>)} />;
    // 播放声音
    case ACTION_VALUE_ENUM.VOICE:
      return <PlayVoice {...props} />;
    // 打开链接
    case ACTION_VALUE_ENUM.LINK:
      return <OpenLink {...(props as import('react').ComponentProps<typeof OpenLink>)} />;
    // 创建新纪录
    case ACTION_VALUE_ENUM.CREATE:
      return <CreateRecord {...props} />;
    // 封装业务流程
    case ACTION_VALUE_ENUM.OPERATION_FLOW:
      return <OperationFlow {...props} />;
    // 激活标签页
    case ACTION_VALUE_ENUM.ACTIVATE_TAB:
      return <ActivateTab {...props} />;
    case ACTION_VALUE_ENUM.SEARCH_WORKSHEET:
      return <SearchWorksheet {...(props as unknown as import('react').ComponentProps<typeof SearchWorksheet>)} />;
  }
  return undefined;
};

export default (props: ActionConfigProps) => functionWrap(CustomActionConfig, { ...props });
