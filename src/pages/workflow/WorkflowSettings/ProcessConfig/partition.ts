const PARTITION_CONTROL_TYPES = new Set([9, 11, 19, 23, 24, 26, 27, 28, 29, 35, 36, 48]);
export const PARTITION_EXECUTE_TYPE = 4;
export const MAX_PARTITION_FIELDS = 3;

type Control = { type: number; controlId: string; controlName: string };
export type PartitionConfiguration = {
  partitionSequence?: boolean;
  executeType?: number;
  partitionControlIds?: string[];
  startNodeControls?: Control[];
};

export function getPartitionOptions(controls: readonly Control[] = []) {
  return controls
    .filter(control => PARTITION_CONTROL_TYPES.has(control.type))
    .map(control => ({ label: control.controlName, value: control.controlId }));
}

export function isValidPartitionSelection(value: unknown): boolean {
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    value.length <= MAX_PARTITION_FIELDS &&
    value.every(id => typeof id === 'string' && id.trim()) &&
    new Set(value).size === value.length
  );
}

export function isSerialExecuteType(executeType: unknown): boolean {
  return executeType === 2 || executeType === 3 || executeType === PARTITION_EXECUTE_TYPE;
}
