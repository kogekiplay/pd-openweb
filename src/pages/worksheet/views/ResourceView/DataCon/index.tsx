import type { ReactNode } from 'react';
import React, { useEffect, useRef, useState } from 'react';
import cx from 'classnames';
import _ from 'lodash';
import styled from 'styled-components';
import { Icon } from 'ming-ui';
import { browserIsMobile } from 'src/utils/common';
import GroupCon from './GroupCon';
import type { FormControl } from 'src/utils/controlTypes';

interface DataConProps {
  resourceview: { keywords?: string; loading?: boolean };
  updateKeyWords: (value: string) => void;
  view: { viewControl?: string };
  controls: FormControl[];
  directoryWidth?: number;
  renderLoading?: () => ReactNode;
}

const Wrap = styled.div`
  width: ${props => (!props.width ? '100%' : props.width + 'px')};
  height: 100%;
  border-right: 1px solid var(--color-border-primary);
  background-color: var(--color-background-primary);
  flex-shrink: 0;
  .dataCon {
    .searchBar {
      height: 44px;
      min-height: 44px;
      width: 100%;
      padding: 0 var(--space-3);
      border-bottom: 1px solid var(--color-border-secondary);
      .icon {
        line-height: 35px;
        font-size: var(--font-2xl);
        color: var(--color-text-disabled);
        &.icon-close {
          cursor: pointer;
        }
        &.icon-search {
          &:hover {
            color: var(--color-text-disabled);
          }
        }
        &:hover {
          color: var(--color-primary);
        }
      }
      input {
        width: 100%;
        height: 36px;
        border: none;
        background: transparent;
        color: var(--color-text-primary);
        padding-left: 6px;
        font-size: var(--font-sm);
      }
    }
  }
  &.mobileResourceViewLeftCon {
    width: auto;
    max-width: 30%;
  }
`;

export default function DataCon(props: DataConProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [loading, setLoading] = useState(true);
  const isMobile = browserIsMobile();

  useEffect(() => {
    setTimeout(() => {
      setLoading(false);
    }, 200);
  });

  const renderContent = () => {
    const { resourceview, updateKeyWords, view, controls } = props;
    const { keywords } = resourceview;
    const { viewControl } = view;
    const str = (controls.find((o: FormControl) => o.controlId === viewControl) || {}).controlName;
    return (
      <div className="dataCon flexColumn h100">
        {isMobile ? (
          <div className="searchBar"></div>
        ) : (
          <div className={cx('searchBar flexRow', {})}>
            <React.Fragment>
              <Icon icon="search" />
              <input
                name="resourceViewDataCon"
                autoComplete="off"
                type="text"
                placeholder={_l('搜索%0', str)}
                ref={inputRef}
                className={cx('flex', { placeholderColor: !keywords })}
                value={keywords}
                onChange={e => updateKeyWords(e.target.value)}
              />
            </React.Fragment>
            {keywords && (
              <Icon
                icon="cancel"
                className="Hand"
                onClick={() => {
                  updateKeyWords('');
                }}
              />
            )}
          </div>
        )}
        <GroupCon {...props} />
      </div>
    );
  };

  return (
    <Wrap width={props.directoryWidth} className={cx('resourceViewLeftCon', { mobileResourceViewLeftCon: isMobile })}>
      {!loading &&
        (_.get(props, 'resourceview.loading') && props.renderLoading ? props.renderLoading() : renderContent())}
    </Wrap>
  );
}
