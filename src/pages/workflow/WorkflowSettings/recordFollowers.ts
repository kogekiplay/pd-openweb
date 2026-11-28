export type FollowerField = {
  addType: number;
  fieldId: string;
  type: number;
  enumDefault?: number | undefined;
  fieldValue?: unknown;
  fieldValueId?: string;
  fieldValueName?: string;
  nodeId?: string;
  nodeName?: string;
};
export type FollowerControl = { controlId: string; type: number; enumDefault?: number };

export function getFollowerFields(controls?: readonly FollowerControl[]): FollowerField[] {
  const control = controls?.[0];
  return control
    ? [
        {
          addType: 1,
          fieldId: control.controlId,
          type: control.type,
          enumDefault: control.enumDefault,
          fieldValue: [26, 27, 48].includes(control.type) ? '[]' : '',
          fieldValueId: '',
          fieldValueName: '',
          nodeId: '',
          nodeName: '',
        },
      ]
    : [];
}

function readMembers(value: unknown): unknown[] {
  if (Array.isArray(value)) return value;
  if (typeof value !== 'string' || !value) return [];
  try {
    const members: unknown = JSON.parse(value);
    return Array.isArray(members) ? members : [];
  } catch {
    return [];
  }
}

export function hasFollowerValue(field?: Pick<FollowerField, 'fieldValueId' | 'nodeId' | 'fieldValue'>): boolean {
  return Boolean(field && (field.fieldValueId || field.nodeId || readMembers(field.fieldValue).length));
}

export function getFollowerValueLabel(field?: FollowerField): string {
  if (!field) return '';
  if (field.fieldValueId || field.nodeId) return [field.nodeName, field.fieldValueName].filter(Boolean).join('-');
  return readMembers(field.fieldValue)
    .flatMap(member =>
      member && typeof member === 'object' && 'fullName' in member && typeof member.fullName === 'string'
        ? [member.fullName]
        : [],
    )
    .join('、');
}
