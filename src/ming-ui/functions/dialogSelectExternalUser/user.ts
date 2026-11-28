type ExternalUser = {
  accountId?: string | undefined;
  name?: string | undefined;
  mobilePhone?: string | undefined;
  email?: string | undefined;
  avatar?: string | undefined;
  appId?: string | undefined;
  appName?: string | undefined;
};

export function normalizeExternalUser<T extends ExternalUser>(user: T) {
  return { ...user, fullname: user.name || user.mobilePhone || user.email || '', phone: user.mobilePhone };
}

export type SelectedExternalUser = ReturnType<typeof normalizeExternalUser<ExternalUser>> & { accountId: string };
