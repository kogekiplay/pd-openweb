import React from 'react';
import _ from 'lodash';
import styled from 'styled-components';
import { pathCompletion } from 'src/utils/common';

const BrandLogoImg = styled.img`
  max-width: 100%;
  object-fit: contain;
  [data-theme='dark'] & {
    box-sizing: border-box;
    padding: var(--space-1) var(--space-3);
    border-radius: var(--radius-md);
    background-color: var(--color-white);
    border: 1px solid var(--color-border-primary);
  }
`;

function Header(props: {
  lineLoading?: boolean | undefined;
  logo?: string | undefined;
  hasGetLogo?: boolean | undefined;
  isDefaultLogo?: boolean | undefined;
  loading?: boolean | undefined;
}) {
  const { lineLoading, logo, hasGetLogo, isDefaultLogo, loading } = props;

  let brandLogo: string | undefined = '';

  if (!window.platformENV.isOverseas && !window.platformENV.isLocal) {
    if (hasGetLogo) {
      brandLogo = isDefaultLogo ? '' : logo;
    } else {
      brandLogo = logo || `${_.get(md, 'global.FileStoreConfig.pictureHost')}/ProjectLogo/default.png`;
    }
  } else {
    const sysBrandLogoUrl = _.get(md, 'global.SysSettings.brandLogoUrl');
    brandLogo =
      logo || (typeof sysBrandLogoUrl === 'string' && sysBrandLogoUrl.includes('emptylogo') ? '' : sysBrandLogoUrl);
  }

  const brandLogoRedirectUrl =
    window.platformENV.isOverseas || window.platformENV.isLocal ? md.global.SysSettings.brandLogoRedirectUrl : '/';

  const renderLogo = () => {
    return (
      <BrandLogoImg
        className="brandLogoImg"
        src={brandLogo}
        height={_.get(md, 'global.SysSettings.brandLogoHeight') || 40}
      />
    );
  };

  return (
    <React.Fragment>
      {lineLoading && <div className="loadingLine"></div>}
      {!loading && !_.get(md, 'global.SysSettings.hideBrandLogo') && brandLogo && (
        <div className="titleHeader">
          {window.isMingDaoApp || !brandLogoRedirectUrl ? (
            renderLogo()
          ) : (
            <a href={pathCompletion(brandLogoRedirectUrl)}>{renderLogo()}</a>
          )}
        </div>
      )}
    </React.Fragment>
  );
}

export default Header;
