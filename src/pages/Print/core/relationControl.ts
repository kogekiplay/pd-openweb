export interface PrintRelationControl {
  controlId?: string | undefined;
  type?: number | undefined;
  attribute?: number | undefined;
  checked?: boolean | undefined;
  coverCid?: string | undefined;
  sourceControlType?: number | undefined;
  sourceControl?: {
    type?: number | undefined;
    options?: unknown[] | undefined;
    advancedSetting?: Record<string, unknown> | undefined;
    [key: string]: unknown;
  } | undefined;
  advancedSetting?: Record<string, unknown> | undefined;
  relationControls?: PrintRelationControl[] | undefined;
  [key: string]: unknown;
}

export const mergeRelationControl = <T extends PrintRelationControl, U extends PrintRelationControl>(
  control: T = {} as T,
  data: U = {} as U,
): T & U => {
  const mergedControl = { ...control, ...data };
  const isSheetField = control.type === 30 || data.type === 30;

  if (!isSheetField) {
    return mergedControl;
  }

  const sourceOptions = data.sourceControl?.options?.length
    ? data.sourceControl.options
    : control.sourceControl?.options;

  return {
    ...mergedControl,
    type: 30,
    sourceControlType: control.sourceControlType || data.sourceControlType,
    ...((control.sourceControl || data.sourceControl) && {
      sourceControl: {
        ...(control.sourceControl || {}),
        ...(data.sourceControl || {}),
        ...(sourceOptions ? { options: sourceOptions } : {}),
      },
    }),
  };
};

export const getRelationCoverControlId = (control?: PrintRelationControl | null): string | undefined => {
  const { coverCid, advancedSetting = {} } = control || {};
  const showtype = (advancedSetting['showtype'] as string | undefined) ?? '3';
  const choosecoverid = advancedSetting['choosecoverid'] as string | undefined;

  return showtype === '3' ? choosecoverid : coverCid;
};

export const isUnsupportedRelationCardControl = (control?: PrintRelationControl | null): boolean => {
  const sourceControlType = control?.sourceControlType || control?.sourceControl?.type;

  return (
    (typeof control?.type === 'number' && [14, 41].includes(control.type)) ||
    (control?.type === 30 && typeof sourceControlType === 'number' && [14, 41].includes(sourceControlType))
  );
};

export const getRelationTitleAdvancedSetting = ({
  relationAdvancedSetting = {},
  sourceAdvancedSetting,
  titleAdvancedSetting,
  sourceControlType,
}: {
  relationAdvancedSetting?: Record<string, unknown> | undefined;
  sourceAdvancedSetting?: Record<string, unknown> | undefined;
  titleAdvancedSetting?: Record<string, unknown> | undefined;
  sourceControlType?: number | undefined;
}): Record<string, unknown> => {
  if (typeof sourceControlType === 'number' && [15, 16].includes(sourceControlType)) {
    return sourceAdvancedSetting && Object.keys(sourceAdvancedSetting).length
      ? sourceAdvancedSetting
      : titleAdvancedSetting || {};
  }

  return Object.assign(relationAdvancedSetting, sourceAdvancedSetting || {});
};

export const getRelationCardPrintConfig = (
  control?: PrintRelationControl | null,
  showControlIds: string[] = [],
  titleControlId?: string,
) => {
  const relationControls = control?.relationControls || [];
  const displayControlIds = Array.isArray(showControlIds) ? showControlIds : [];
  const showControlsList = displayControlIds
    .map(controlId =>
      relationControls.find(
        item =>
          item.controlId === controlId && (titleControlId ? item.controlId !== titleControlId : item.attribute !== 1),
      ),
    )
    .filter((item): item is PrintRelationControl => Boolean(item) && !isUnsupportedRelationCardControl(item));
  const coverControlId = getRelationCoverControlId(control);
  const hasCoverControl =
    Boolean(coverControlId) &&
    displayControlIds.includes(coverControlId as string) &&
    relationControls.some(item => item.controlId === coverControlId);

  return { showControlsList, coverControlId, hasCoverControl };
};
