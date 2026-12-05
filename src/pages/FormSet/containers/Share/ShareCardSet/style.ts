import styled from 'styled-components';
import { CustomButton } from 'worksheet/components/Basics';

export const Con = styled.div`
  .shareCard {
    position: relative;
    width: 320px;
    min-height: 110px;
    border-radius: var(--radius-sm);
    .card {
      width: 100%;
      min-height: 110px;
      background-color: var(--color-background-primary);
      background-clip: padding-box;
      padding: 19px 19px 18px var(--space-4);
      position: relative;
      z-index: 9;
      box-shadow: var(--shadow-lg);
      display: flex;
      flex-direction: column;
      .desc {
        display: -webkit-box;
        -webkit-box-orient: vertical;
        -webkit-line-clamp: 2;
        overflow: hidden;
        text-overflow: ellipsis;
        line-height: 24px;
      }
      .title {
        line-height: 17px;
        display: -webkit-box;
        -webkit-box-orient: vertical;
        -webkit-line-clamp: 2;
        overflow: hidden;
        text-overflow: ellipsis;
      }
    }
    .content {
      gap: 10px;
      display: flex;
    }
    .iconWrap {
      width: 48px;
      height: 48px;
      img {
        max-width: 100%;
        max-height: 100%;
        object-fit: contain;
      }
    }
    .arrow {
      position: absolute;
      display: block;
      width: 22px;
      height: 22px;
      overflow: hidden;
      background: 0 0;
      pointer-events: none;
      left: 0;
      transform: translate(-100%);
      top: 12px;
      z-index: 9;
      > span {
        box-shadow: var(--shadow-md);
        transform: translate(11px) rotate(135deg);
        position: absolute;
        inset: 0;
        display: block;
        width: 11.3137085px;
        height: 11.3137085px;
        margin: auto;
        content: '';
        pointer-events: auto;
        border-radius: 0 0 var(--radius-sm);
        pointer-events: none;
        &::before {
          position: absolute;
          top: -11.3137085px;
          left: -11.3137085px;
          width: 33.9411255px;
          height: 33.9411255px;
          background: var(--color-background-primary);
          background-repeat: no-repeat;
          background-position: -10px -10px;
          content: '';
          clip-path: path(
            'M 9.849242404917499 24.091883092036785 A 5 5 0 0 1 13.384776310850237 22.627416997969522 L 20.627416997969522 22.627416997969522 A 2 2 0 0 0 22.627416997969522 20.627416997969522 L 22.627416997969522 13.384776310850237 A 5 5 0 0 1 24.091883092036785 9.849242404917499 L 23.091883092036785 9.849242404917499 L 9.849242404917499 23.091883092036785 Z'
          );
        }
      }
    }
  }
  .wxPublicWrap {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    justify-content: space-between;
    align-items: center;
    li {
      width: 60px;
      height: 60px;
      border-radius: var(--radius-sm);
      border: 1px solid var(--color-border-secondary);
      text-align: center;
      position: relative;
      &:hover {
        .current {
          opacity: 1;
        }
      }
      img {
        height: 100%;
        width: auto;
      }
      .current {
        position: absolute;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        line-height: 60px;
        background: var(--color-overlay-ink-20);
        border-radius: var(--radius-sm);
        opacity: 0;
        &.visible {
          opacity: 1;
        }
        .Icon {
          color: var(--color-white);
        }
      }
    }
  }
  .fillInput {
    border-color: var(--color-border-primary) !important;
    &:hover {
      border-color: var(--color-border-tertiary) !important;
    }
    &:focus {
      border-color: var(--color-primary) !important;
    }
  }
  .customImgWrap {
    width: 58px;
    height: 58px;
    position: relative;
    .fileImage {
      max-height: 100%;
      max-width: 100%;
      object-fit: contain;
    }
    .mask {
      opacity: 0;
      background-color: var(--color-background-overlay);
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      .deleteBtn {
        width: 32px;
        height: 24px;
        background: var(--color-background-primary);
        border-radius: var(--radius-sm);
        display: flex;
        align-items: center;
        justify-content: center;
        position: absolute;
        left: 12px;
        bottom: 12px;
        &:hover {
          .Icon {
            color: var(--color-error) !important;
          }
        }
      }
    }
    &:hover {
      .mask {
        opacity: 1;
      }
    }
  }
`;

export const UploadBtn = styled(CustomButton)`
  border: 1px solid var(--color-border-secondary);
  width: fit-content;
  &.disabled {
    cursor: not-allowed;
    background-color: var(--color-background-secondary);
  }
  .icon {
    display: inline-block;
    position: relative;
    top: 3px;
    margin-right: var(--space-1);
    font-size: var(--font-2xl);
  }
`;
