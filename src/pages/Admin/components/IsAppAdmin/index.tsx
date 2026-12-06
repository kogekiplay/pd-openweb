import cx from 'classnames';
import styled from 'styled-components';
import { Icon, SvgIcon } from 'ming-ui';
import { checkIsAppAdmin } from 'ming-ui/functions';
import { transferExternalLinkUrl } from 'src/pages/AppHomepage/AppCenter/utils';
import { pathCompletion } from 'src/utils/common';

const Wrap = styled.div`
  .iconWrap {
    width: 22px;
    height: 22px;
    border-radius: var(--radius-sm);
    margin-right: 10px;
    text-align: center;
    padding-top: 3px;
  }
`;

type IsAppAdminProps = {
  appId?: string | undefined;
  appName?: string | undefined;
  iconUrl?: string | undefined;
  iconColor?: string | undefined;
  createType?: number | undefined;
  urlTemplate?: string | undefined;
  projectId?: string | undefined;
  defaultIcon?: string | undefined;
  className?: string | undefined;
  desc?: React.ReactNode;
  ckeckSuccessCb?: (() => void) | undefined;
  passCheckManager?: boolean | undefined;
  [key: string]: unknown;
};

export default function IsAppAdmin(props: IsAppAdminProps) {
  const {
    appId,
    appName,
    iconUrl,
    iconColor,
    createType,
    urlTemplate,
    projectId,
    defaultIcon,
    className,
    desc = undefined,
    ckeckSuccessCb,
    passCheckManager,
  } = props;

  return (
    <Wrap className={`flexRow overflowHidden ${className}`}>
      <div className="iconWrap" style={{ backgroundColor: iconColor }}>
        {iconUrl ? <SvgIcon url={iconUrl} fill="var(--color-white)" size={16} /> : <Icon icon={defaultIcon} />}
      </div>
      <div
        className={cx('flex nameBox ellipsis Font14', {
          'Hand hoverColorPrimary': appName && appName !== _l('已删除'),
        })}
        onClick={() => {
          if (!appName || appName === _l('已删除')) return;
          if (createType === 1) {
            window.open(transferExternalLinkUrl(urlTemplate, projectId!, appId!));
          } else {
            if (passCheckManager) {
              window.open(pathCompletion(`/app/${appId}`));
              return;
            }

            checkIsAppAdmin({
              appId,
              appName: appName!,
              callback: () => {
                ckeckSuccessCb ? ckeckSuccessCb() : window.open(pathCompletion(`/app/${appId}`));
              },
            } as Parameters<typeof checkIsAppAdmin>[0]);
          }
        }}
      >
        <div className="w100 ellipsis" title={appName}>
          {appName}
        </div>
        {desc && <div className="desc ellipsis Font12 textDisabled">{desc}</div>}
      </div>
    </Wrap>
  );
}
