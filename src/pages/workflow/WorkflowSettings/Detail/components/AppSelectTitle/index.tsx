import type { ReactNode } from 'react';
import { getPeerEnvironmentUrl, isSandboxEnvironment } from 'src/utils/domain/app/sandbox';

type Props = {
  data: { appId?: string };
  selectAppItem?: { name: string; otherApkName?: string } | undefined;
  invalidText: string;
  placeholder?: ReactNode;
  peerPath?: string | undefined;
};

export default function AppSelectTitle({ data, selectAppItem, invalidText, placeholder, peerPath }: Props) {
  if (!data.appId) return <span className="textPlaceholder">{placeholder ?? _l('请选择')}</span>;
  if (selectAppItem) {
    return (
      <>
        <span>{selectAppItem.name}</span>
        {selectAppItem.otherApkName && <span className="textSecondary">（{selectAppItem.otherApkName}）</span>}
      </>
    );
  }
  if (!isSandboxEnvironment()) return <span className="errorColor">{invalidText}</span>;

  const url = getPeerEnvironmentUrl(peerPath || `/worksheet/${encodeURIComponent(data.appId)}`);
  return (
    <>
      <span className="Normal" style={{ color: 'var(--color-warning-text)' }}>
        {_l('已删除/未开启沙盒')}
      </span>
      {url && (
        <a
          className="Normal colorPrimary hoverColorPrimaryDark mLeft5"
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          onClick={event => event.stopPropagation()}
        >
          {_l('查看生产应用')}
        </a>
      )}
    </>
  );
}
