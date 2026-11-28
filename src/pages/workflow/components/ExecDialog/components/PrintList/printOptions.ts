interface Template {
  id: string;
}

interface AvailableTemplate {
  id?: string | undefined;
  disabled?: boolean | undefined;
  allowEditAfterPrint?: boolean | undefined;
}

export function printRequestKey(worksheetId: string, rowId: string, templates: readonly Template[]): string {
  return templates.length ? JSON.stringify([worksheetId, rowId, templates.map(item => item.id)]) : '';
}

export function getApprovalPrintMode(systemPrintEnabled: boolean, templateCount: number) {
  if (!templateCount) return systemPrintEnabled ? 'system' : 'hidden';
  return templateCount === 1 && !systemPrintEnabled ? 'template' : 'menu';
}

export function selectPrintTemplates<T extends Template>(
  templates: readonly T[],
  available: readonly AvailableTemplate[],
): (T & { allowEditAfterPrint: boolean | undefined })[] {
  const enabled = new Map(available.filter(item => !item.disabled).map(item => [item.id, item]));
  return templates.flatMap(template => {
    const match = enabled.get(template.id);
    return match ? [{ ...template, allowEditAfterPrint: match.allowEditAfterPrint }] : [];
  });
}
