import type { ReactElement } from 'react';
import { useSetState } from 'react-use';
import Trigger from '@rc-component/trigger';
import PropTypes from 'prop-types';
import styled from 'styled-components';
import { LoadDiv } from 'ming-ui';

const Popup = styled.div`
  position: relative;
  background-color: var(--color-background-primary);
  padding: 15px 15px var(--space-3);
  width: 230px;
  box-shadow: var(--shadow-lg);
  border-radius: var(--radius-sm);
  .error {
    color: var(--color-error-text);
    text-align: center;
    line-height: 130px;
  }
  .tip {
    font-size: var(--font-md);
    color: var(--color-text-primary);
    margin-bottom: 10px;
    font-weight: bold;
    text-align: center;
  }
  .loadingCon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    height: 130px;
  }
  &::before {
    content: '';
    position: absolute;
    width: 0px;
    height: 0px;
    border-left: 12px solid transparent;
    border-right: 12px solid transparent;
    border-bottom: 11px solid var(--color-border-secondary);
    top: -11px;
    left: calc(50% - 12px);
  }
  &::after {
    content: '';
    position: absolute;
    width: 0px;
    height: 0px;
    border-left: 10px solid transparent;
    border-right: 10px solid transparent;
    border-bottom: 10px solid var(--color-background-primary);
    top: -10px;
    left: calc(50% - 10px);
  }
  &.top {
    &::before {
      border-bottom: none;
      border-top: 11px solid var(--color-border-secondary);
      top: auto;
      bottom: -11px;
    }
    &::after {
      border-bottom: none;
      border-top: 10px solid var(--color-background-primary);
      top: auto;
      bottom: -10px;
    }
  }
`;

type QrPopupProps = {
  popupPosition?: string;
  tip?: string;
  getLink?: () => PromiseLike<{ linkUrl?: string }>;
  data?: string;
  children: ReactElement;
};

export default function QrPopup(props: QrPopupProps) {
  const { popupPosition = 'bottom', tip, getLink, data, children } = props;

  const [{ popupVisible, loading, link }, setState] = useSetState({
    popupVisible: false,
    loading: !data,
    link: data,
  });

  const handleVisible = (newVisible: boolean) => {
    if (newVisible && !link && getLink) {
      setState({ popupVisible: newVisible });
      getLink().then(res => setState({ link: res.linkUrl!, loading: false }));
    } else {
      setState({ popupVisible: newVisible });
    }
  };

  return (
    <Trigger
      popupVisible={popupVisible}
      onPopupVisibleChange={newVisible => handleVisible(newVisible)}
      popupAlign={{
        offset: [0, popupPosition === 'bottom' ? 13 : -13],
        points: popupPosition === 'bottom' ? ['tc', 'bc'] : ['bc', 'tc'],
      }}
      autoDestroy
      action={['click']}
      popup={
        <Popup className={popupPosition}>
          {tip && <div className="tip">{tip}</div>}
          {loading ? (
            <div className="loadingCon">
              <LoadDiv size="small" />
            </div>
          ) : (
            <img
              src={link}
              style={{
                height: 200,
                width: 200,
                backgroundColor: 'var(--color-white)',
                padding: 6,
                borderRadius: 'var(--radius-xs)',
                boxSizing: 'border-box',
              }}
            />
          )}
        </Popup>
      }
    >
      {children}
    </Trigger>
  );
}

QrPopup.propTypes = {
  tip: PropTypes.string,
  data: PropTypes.string,
  popupPosition: PropTypes.string,
  getLink: PropTypes.func,
  children: PropTypes.element.isRequired,
};
