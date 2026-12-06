import React from 'react';
import { shallowEqual } from 'react-redux';
import cx from 'classnames';
import _ from 'lodash';
import styled from 'styled-components';
import { Icon, MdLink } from 'ming-ui';
import { VersionProductType } from 'src/utils/enum';
import { getFeatureStatus } from 'src/utils/project';
import { dataIntegrationList, list } from './config';

const Wrap = styled.div`
  width: 241px;
  height: 100%;
  background: var(--color-background-primary);
  border-radius: 0px 0px 0px 0px;
  border-right: 1px solid var(--color-border-secondary);
  .pLeft18 {
    padding-left: 18px;
  }
  .pTop28 {
    padding-top: 28px;
  }
  li {
    width: 230px;
    height: 44px;
    border-radius: 0 var(--radius-pill) var(--radius-pill) 0;
    a {
      display: inline-flex;
      align-items: center;
      width: 100%;
      line-height: 44px;
      color: var(--color-text-primary);
      i,
      .icon {
        color: var(--color-text-secondary);
      }
    }
    &.cur {
      background: var(--color-primary-transparent);
      a {
        color: var(--color-primary-text);
        i,
        .icon {
          color: var(--color-primary);
        }
      }
      &:hover {
        background: var(--color-primary-transparent);
      }
    }
    &:hover {
      background: var(--color-background-hover);
    }
  }
`;

class Sidenav extends React.Component<any, any> {
  override componentDidUpdate(prevProps: Readonly<{ match?: { params?: { type?: string | undefined } } }>) {
    if (!shallowEqual(prevProps, this.props)) {
      const { params = {} } = (this.props as { match: { params?: { type?: string | undefined } } }).match;
      !params.type ? localStorage.removeItem('integrationUrl') : safeLocalStorageSetItem(`integrationUrl`, params.type);
    }
  }
  override render() {
    const { match = { params: {} }, menuAuth = {}, currentProjectId } = this.props;
    const { type = '' } = match.params;
    const hasDataIntegrationAuth = !_.get(window, 'md.global.SysSettings.hideDataPipeline') && menuAuth.hasAccess;

    return (
      <Wrap>
        <div className="textSecondary pTop28 pLeft18">{_l('API 集成')}</div>
        <ul className="mTop12">
          {list.map((o, index) => {
            return (
              <li
                key={index}
                className={cx('Bold Font14', { cur: o.type === type || (!type && o.type === 'connect') })}
              >
                <MdLink className="pLeft18 overflow_ellipsis pRight10" to={`/integration/${o.type}`}>
                  <Icon icon={o.icon} className="mRight8 Font20 TxtMiddle" /> {o.txt}
                </MdLink>
              </li>
            );
          })}
        </ul>
        {hasDataIntegrationAuth && (
          <React.Fragment>
            <div className="textSecondary pTop28 pLeft18">
              <span>{_l('数据集成')}</span>
            </div>
            <ul className="mTop12">
              {dataIntegrationList.map((o, index) => {
                if (
                  (o.type === 'dataConnect' && menuAuth.noCreateTaskMenu) ||
                  (o.type === 'task' && menuAuth.noSyncTaskMenu) ||
                  (o.type === 'source' && menuAuth.noSourceMenu) ||
                  (o.type === 'dataMirror' &&
                    (menuAuth.noMirrorMenu || !getFeatureStatus(currentProjectId, VersionProductType.dataMirror))) ||
                  (o.type === 'stats' && menuAuth.noStatsMenu)
                ) {
                  return null;
                }

                return (
                  <li key={index} className={cx('Bold', { cur: o.type === type || (!type && o.type === 'connect') })}>
                    <MdLink className="pLeft18 overflow_ellipsis pRight10" to={`/integration/${o.type}`}>
                      <Icon icon={o.icon} className="mRight8 Font20 TxtMiddle" /> {o.txt}
                    </MdLink>
                  </li>
                );
              })}
            </ul>
          </React.Fragment>
        )}
      </Wrap>
    );
  }
}

export default Sidenav;
