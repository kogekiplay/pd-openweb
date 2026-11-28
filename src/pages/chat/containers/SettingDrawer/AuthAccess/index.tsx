import { useState } from 'react';
import AuthorizedApp from 'src/pages/Personal/AuthorizedApp';
import PersonalAccessToken from 'src/pages/Personal/personalAccessToken';

export type AuthTab = 'pat' | 'authorizedApp';

export default function AuthAccess({ defaultTab = 'pat' }: { defaultTab?: AuthTab }) {
  const [activeTab, setActiveTab] = useState(defaultTab);
  return (
    <div className="flexColumn minHeight0 h100">
      <div className="flexRow mBottom16" role="tablist">
        {(
          [
            ['pat', _l('个人访问令牌')],
            ['authorizedApp', _l('已授权第三方应用')],
          ] as const
        ).map(([tab, label]) => (
          <button
            key={tab}
            type="button"
            role="tab"
            aria-selected={activeTab === tab}
            className={`mRight20 ${activeTab === tab ? 'bold colorPrimary' : 'textSecondary'}`}
            onClick={() => setActiveTab(tab)}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="flex minHeight0" role="tabpanel">
        {activeTab === 'pat' ? <PersonalAccessToken /> : <AuthorizedApp />}
      </div>
    </div>
  );
}
