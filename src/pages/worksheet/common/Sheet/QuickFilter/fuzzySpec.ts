// WorkSheetFilter/enum 加载时会调用全局 _l，纯函数仅使用这两个协议值，由测试对照枚举校验。
const FILTER_CONDITION_TYPE = { LIKE: 1, TEXT_ALLCONTAIN: 29 } as const;
const FUZZY_SPEC_TEXT_TYPES = new Set([1, 2, 3, 4, 5, 7, 32, 33, 41]);

type FuzzySpecCondition = {
  dataType?: number | undefined;
  filterType?: number | undefined;
  advancedSetting?: { completematch?: string | undefined; [key: string]: unknown } | undefined;
  values?: string[] | undefined;
};

export function parseFuzzySpecValues(rawValue: string): string[] | null {
  const trimmed = rawValue.trim();
  if (!/^\d+(?:\.\d+)?(?:\s*[*×xX]\s*\d+(?:\.\d+)?)+$/.test(trimmed)) return null;

  // 分隔符保留在后一段开头，让「*5.4」只匹配对应的规格片段。
  return trimmed.replace(/\s+/g, '').split(/(?=[*×xX])/);
}

export function normalizeFuzzySpecCondition<T extends FuzzySpecCondition>(
  condition: T,
  values: string[],
): T & { values: string[] } {
  // 多值粘贴沿用 LIKE 的「任一包含」，仅单个规格改为「同时包含」。
  if (
    condition.filterType === FILTER_CONDITION_TYPE.LIKE &&
    condition.dataType !== undefined &&
    FUZZY_SPEC_TEXT_TYPES.has(condition.dataType) &&
    condition.advancedSetting?.completematch !== '1' &&
    values.length === 1 &&
    typeof values[0] === 'string'
  ) {
    const specValues = parseFuzzySpecValues(values[0]);

    if (specValues !== null) {
      return { ...condition, filterType: FILTER_CONDITION_TYPE.TEXT_ALLCONTAIN, values: specValues };
    }
  }

  return { ...condition, values };
}
