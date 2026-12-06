import { lazy, Suspense } from 'react';
import LoadDiv from 'ming-ui/components/LoadDiv';
import { MINGO_TASK_TYPE } from './ChatBot/enum';

const Agent = lazy(() => import('src/components/Agent'));
const MingoWelcome = lazy(() => import('./ChatBot/components/MingoWelcome'));
const HelpAgentChat = lazy(() => import('./HelpAgentChat'));
const CustomBot = lazy(() => import('./modules/AgentPromptGenBot'));
const AppInfoOptimizationBot = lazy(() => import('./modules/AppInfoOptimizationBot'));
const CreateRecordBot = lazy(() => import('./modules/CreateRecordBot'));
const CreateWorksheetBot = lazy(() => import('./modules/CreateWorksheetBot'));
const CreateWorksheetDataBot = lazy(() => import('./modules/CreateWorksheetDataBot'));

const agentRuntime = { autoFocus: true };

export default function MingoEntry(props: Parameters<typeof MingoTask>[0]) {
  return (
    <Suspense fallback={<LoadDiv />}>
      <MingoTask {...props} />
    </Suspense>
  );
}

type MingoTaskProps = {
  taskType: number;
  sheetList?: unknown;
  base?: unknown;
  updateIsChatting?: ((value: boolean) => void) | undefined;
  setTitle?: ((title: string) => void) | undefined;
  onUpdateTaskType?: ((type: number) => void) | undefined;
  onClose?: (() => void) | undefined;
  onBack?: (() => void) | undefined;
  [key: string]: unknown;
};

function MingoTask({
  taskType,
  sheetList,
  base,
  updateIsChatting = () => {},
  setTitle = () => {},
  onUpdateTaskType = () => {},
  onClose = () => {},
  onBack = () => {},
}: MingoTaskProps) {
  if (taskType === MINGO_TASK_TYPE.MINGDAO_HELP_ASSISTANT) {
    // 抽屉默认态：直接渲染新 mingo 首页 MingoWelcome（原由已下线的人工客服 HelpBot 托管）。
    // 点击首页建议/输入提交时切到对应任务（如 CREATE_APP_ASSIGNMENT 走新 agent）。
    return (
      <MingoWelcome
        onStartTask={task => {
          updateIsChatting(true);
          onUpdateTaskType(task.type);
        }}
      />
    );
  } else if (taskType === MINGO_TASK_TYPE.CREATE_WORKSHEET_ASSIGNMENT) {
    return (
      <CreateWorksheetBot
        sheetList={sheetList}
        base={base}
        setTitle={setTitle}
        onClose={() => {
          onBack();
          onClose();
        }}
      />
    );
  } else if (taskType === MINGO_TASK_TYPE.CREATE_RECORD_ASSIGNMENT) {
    return <CreateRecordBot base={base} onClose={onClose} onBack={onBack} />;
  } else if (taskType === MINGO_TASK_TYPE.CREATE_WORKSHEET_DATA_ASSIGNMENT) {
    return <CreateWorksheetDataBot base={base} onClose={onClose} onBack={onBack} />;
  } else if (taskType === MINGO_TASK_TYPE.APP_INFO_OPTIMIZATION) {
    return <AppInfoOptimizationBot base={base} onClose={onClose} onBack={onBack} />;
  } else if (taskType === MINGO_TASK_TYPE.CUSTOM_BOT) {
    return <CustomBot base={base} onClose={onClose} onBack={onBack} />;
  } else if (taskType === MINGO_TASK_TYPE.MINGDAO_HELP_CHAT) {
    return <HelpAgentChat updateIsChatting={updateIsChatting} />;
  } else if (taskType === MINGO_TASK_TYPE.CREATE_APP_ASSIGNMENT) {
    return <Agent runtime={agentRuntime} />;
  }

  return null;
}
