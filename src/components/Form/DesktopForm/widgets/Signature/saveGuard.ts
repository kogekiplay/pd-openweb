export interface SavingRef {
  current: boolean;
}

export async function runWithSavingLock(
  savingRef: SavingRef,
  setSaving: (saving: boolean) => void,
  task: () => Promise<void>,
): Promise<boolean> {
  if (savingRef.current) {
    return false;
  }

  savingRef.current = true;
  setSaving(true);
  try {
    await task();
    return true;
  } finally {
    savingRef.current = false;
    setSaving(false);
  }
}

export async function persistSignatureUrl({
  signUrl,
  isPublic,
  hasAccount,
  editSign,
  onChange,
  onSuccess,
}: {
  signUrl: string;
  isPublic: boolean;
  hasAccount: boolean;
  editSign: (args: { url: string }) => Promise<unknown>;
  onChange: (url: string) => void;
  onSuccess: () => void;
}): Promise<boolean> {
  if (isPublic) {
    onSuccess();
    onChange(signUrl);
    return true;
  }

  if (!hasAccount) {
    return false;
  }

  const result = await editSign({ url: signUrl });
  if (!result) {
    return false;
  }

  onSuccess();
  onChange(signUrl);
  return true;
}
