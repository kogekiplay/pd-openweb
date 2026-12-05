import _ from 'lodash';

export interface GlobalSearchUrlParams {
  searchKey?: string | null | undefined;
  searchType?: string | null | undefined;
  appId?: string | null | undefined;
}

export const buildGlobalSearchUrl = ({ searchKey, searchType, appId }: GlobalSearchUrlParams = {}): string => {
  const query: string[] = [`search_key=${encodeURIComponent(searchKey ?? '')}`];

  if (searchType) {
    query.push(`search_type=${encodeURIComponent(searchType)}`);
  }

  if (appId) {
    query.push(`appId=${encodeURIComponent(appId)}`);
  }

  return `/search?${query.join('&')}`;
};

export class RequestSequenceGuard {
  private seq = 0;

  next(): number {
    this.seq += 1;
    return this.seq;
  }

  isLatest(token: number): boolean {
    return token === this.seq;
  }

  invalidate(): void {
    this.seq += 1;
  }
}

export const getAppResultCodeText = (code: number | null | undefined, name: string) => {
  if (code === 2) {
    return _l('数据正在初始化，请耐心等待');
  }

  if (code === 3) {
    return `“${name}” ${_l('无法使用此功能，请升级')}`;
  }

  return null;
};

export const getCurrentProjectId = () => {
  if (!_.get(md, 'global.Account.projects') || _.get(md, 'global.Account.projects').length === 0) return '';

  let id = localStorage.getItem('currentProjectId');

  if (!id || !md.global.Account.projects.find(l => l.projectId === id)) {
    return md.global.Account.projects[0].projectId;
  }

  return localStorage.getItem('currentProjectId');
};

export const getImgUrl = (url: string | null | undefined) => {
  return url ? url.replace(/imageView2\/\d\/w\/\d+\/h\/\d+(\/q\/\d+)?/, 'imageView2/1/w/100/h/100/q/90') : '';
};
