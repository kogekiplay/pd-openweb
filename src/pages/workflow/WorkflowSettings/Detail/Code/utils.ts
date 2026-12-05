export function getCodeForSave<T>({ editorCode, stateCode }: { editorCode: T | undefined; stateCode: T }) {
  return editorCode === undefined ? stateCode : editorCode;
}

export function shouldSyncCodeMirrorContent({
  codeChanged,
  fullCodeChanged,
  changedFromEditor,
}: {
  codeChanged: boolean;
  fullCodeChanged: boolean;
  changedFromEditor: boolean;
}) {
  return fullCodeChanged || (codeChanged && !changedFromEditor);
}
