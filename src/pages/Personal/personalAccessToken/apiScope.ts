export const API_SCOPE_TYPE = { ALL: 1, SPECIFIC: 2 } as const;

type ApiScope = { apiScopeType?: number | null | undefined; scopeCodes?: readonly number[] | null | undefined };

export function getApiScopeType(scopeCodes: readonly number[], leafCodes: readonly number[]) {
  return leafCodes.length && leafCodes.every(code => scopeCodes.includes(code))
    ? API_SCOPE_TYPE.ALL
    : API_SCOPE_TYPE.SPECIFIC;
}

export function getApiScopeFormData(data: ApiScope, defaults: number[], leafCodes: number[]) {
  if (data.apiScopeType === API_SCOPE_TYPE.ALL) {
    return { apiScopeType: API_SCOPE_TYPE.ALL, scopeCodes: defaults };
  }

  const scopeCodes = [...(data.scopeCodes ?? [])];
  const apiScopeType = data.apiScopeType == null ? getApiScopeType(scopeCodes, leafCodes) : API_SCOPE_TYPE.SPECIFIC;
  return { apiScopeType, scopeCodes };
}

export function getApiScopeSubmitData(data: ApiScope) {
  const all = data.apiScopeType === API_SCOPE_TYPE.ALL;
  return {
    apiScopeType: all ? API_SCOPE_TYPE.ALL : API_SCOPE_TYPE.SPECIFIC,
    scopeCodes: all ? [] : (data.scopeCodes ?? []),
  };
}
