import { compatibleMDJS } from 'src/utils/services/project';

export function normalizeSelectedApp(app: unknown) {
  if (!app || typeof app !== 'object') return null;
  const id = Reflect.get(app, 'id') || Reflect.get(app, 'appId');
  const name = Reflect.get(app, 'name') || Reflect.get(app, 'appName');
  const projectId = Reflect.get(app, 'projectId');
  if (typeof id !== 'string' || !id || typeof name !== 'string' || !name) return null;
  return { id, name, projectId: typeof projectId === 'string' ? projectId : undefined };
}

export function chooseMingoApp(
  projectId: string | undefined,
  onChoose: (app: NonNullable<ReturnType<typeof normalizeSelectedApp>>) => void,
  onFinish: () => void,
) {
  let opened = false;
  try {
    compatibleMDJS(
      'chooseImage',
      {
        knowledge: false,
        showAppList: 2,
        projectId,
        success: (result: unknown) => {
          const app = normalizeSelectedApp(result && typeof result === 'object' ? Reflect.get(result, 'app') : null);
          try {
            if (app) onChoose(app);
          } finally {
            onFinish();
          }
        },
        cancel: onFinish,
        fail: onFinish,
      },
      undefined,
      () => {
        opened = true;
      },
    );
  } catch {
    return false;
  }
  return opened;
}
