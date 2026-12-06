import { Carousel } from 'antd';
import cx from 'classnames';
import _ from 'lodash';
import styled from 'styled-components';
import { browserIsMobile } from 'src/utils/common';
import { coverUrls } from './utils';

const CarouselWrapper = styled(Carousel)`
  &.slick-slider .slick-dots {
    left: unset !important;
    right: 12px !important;
    bottom: 16px !important;
    margin: 0 !important;
    li {
      width: 10px;
      height: 10px;
      button {
        width: 100%;
        height: 100%;
        border-radius: 50%;
        border: 1px solid var(--color-white);
        background-color: transparent;
        box-shadow: var(--shadow-md);
        opacity: 1;
        &:hover {
          opacity: 1;
          background-color: var(--color-white);
        }
      }
      &.slick-active {
        width: 10px;
        button {
          background-color: var(--color-white) !important;
        }
      }
    }
  }
  .bulletinSlide {
    overflow: hidden;
    outline: none;
    &:focus-visible {
      box-shadow: inset 0 0 0 2px var(--pd-focus-ring, var(--color-primary-focus));
    }
  }
  .image {
    background-color: var(--color-background-inverse);
    background-repeat: no-repeat;
    background-position: center;
    background-size: cover;
    transition: transform 0.24s ease-out;
    &:hover {
      transform: scale(1.03);
    }
  }
  .explain {
    position: absolute;
    bottom: 0;
    left: 0;
    right: 0;
    width: 100%;
    max-height: 100%;
    padding: ${({ isMobile }) =>
      isMobile ? 'var(--space-4) 70px 10px var(--space-4)' : 'var(--space-8) 160px var(--space-4) var(--space-4)'};
    isolation: isolate;
    &::before {
      content: '';
      position: absolute;
      inset: 0;
      z-index: 0;
      pointer-events: none;
      background: linear-gradient(
        180deg,
        transparent 0%,
        var(--color-background-inverse) 54%,
        var(--color-background-inverse) 100%
      );
      opacity: 0.78;
    }
    .titleText {
      position: relative;
      z-index: 1;
      color: var(--color-white);
      font-size: ${({ isMobile }) => (isMobile ? '15px' : '17px')};
      font-weight: bold;
      text-shadow: var(--shadow-sm);
    }
  }
`;

const BulletinSkeleton = styled.div`
  flex: 1;
  padding: var(--space-6);
  .skeletonBlock {
    width: 100%;
    height: 100%;
    background-color: var(--color-background-secondary);
    border-radius: var(--radius-md);
  }
`;

type Bulletin = { url: string; link?: string; title?: string; description?: string };
export type BulletinBoardProps = { loading?: boolean; platformSetting?: { bulletinBoards?: Bulletin[] } | undefined; height: number };

export default function BulletinBoard(props: BulletinBoardProps) {
  const { loading, platformSetting = {}, height } = props;
  const { bulletinBoards = [] } = platformSetting;
  const isMobile = browserIsMobile();

  if (loading) {
    return (
      <BulletinSkeleton>
        <div className="skeletonBlock pd-shimmer" style={{ height: height - 48 }}></div>
      </BulletinSkeleton>
    );
  }

  return (
    <CarouselWrapper autoplay={true} isMobile={isMobile}>
      {bulletinBoards
        .concat(!bulletinBoards.length ? [{ url: `${md.global.FileStoreConfig.pictureHost}/${coverUrls[0]}` }] : [])
        .map((item, i) => {
          const imageUrl = isMobile ? `${item.url}${item.url.includes('?') ? '&' : '?'}imageView2/2/h/400` : item.url;

          const openLink = item.link ? () => window.open(item.link) : undefined;

          return (
            <div
              key={i}
              className="Relative bulletinSlide"
              style={{ height: `${height}px` }}
              role={openLink ? 'button' : undefined}
              tabIndex={openLink ? 0 : undefined}
              aria-label={openLink ? item.title || _l('查看公告') : undefined}
              onClick={openLink || _.noop}
              onKeyDown={
                openLink
                  ? e => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        openLink();
                      }
                    }
                  : undefined
              }
            >
              <div
                className={cx('image', { pointer: item.link })}
                style={{
                  backgroundImage: `url(${imageUrl})`,
                  height: `${height}px`,
                }}
              />
              {item.title && (
                <div
                  className={cx('explain', { pointer: item.link })}
                  style={{ paddingRight: bulletinBoards.length === 1 ? 16 : bulletinBoards.length * 16 + 12 }}
                >
                  <div className="titleText">{item.title}</div>
                </div>
              )}
            </div>
          );
        })}
    </CarouselWrapper>
  );
}
