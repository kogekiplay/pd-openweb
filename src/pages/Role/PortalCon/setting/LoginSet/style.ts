import styled from 'styled-components';
import cbg from '../img/center.png';
import cCbg from '../img/centerC.png';
import rbg from '../img/right.png';
import rCbg from '../img/rightC.png';

export const Wrap = styled.div`
  position: relative;
  height: calc(100% - 100px);
  overflow: hidden;
  .content {
    padding: var(--space-6);
    height: calc(100% - 68px);
    overflow: auto;
  }
  .pageTitle {
    width: 592px;
    height: 36px;
    background: var(--color-background-primary);
    border: 1px solid var(--color-border-secondary);
    border-radius: var(--radius-sm);
    padding: 0 14px;
    &:hover {
      border: 1px solid var(--color-text-disabled);
    }
    &:focus {
      border: 1px solid var(--color-primary);
    }
  }
  .uploadLogo {
    width: 240px;
    height: 80px;
    background: var(--color-background-primary);
    border: 2px dashed var(--color-border-secondary);
    border-radius: var(--radius-sm);
    line-height: 80px;
    position: relative;
    color: var(--color-primary-text);
    padding: 6px;
    .upload_logo {
      height: 100%;
      width: 100%;
      font-weight: 500;
      i {
        vertical-align: top;
        display: inline-block;
        line-height: 62px;
      }
      span {
        font-size: var(--font-lg);
        vertical-align: top;
        display: inline-block;
        line-height: 64px;
      }
    }
    .delete {
      position: absolute;
      right: -9px;
      top: -9px;
      color: var(--color-text-tertiary);
      display: none;
      background: var(--color-background-primary);
      border-radius: 50%;
      &:hover {
        color: var(--color-primary-text);
      }
    }
    &:hover {
      background: var(--color-primary-10);
      border: 2px dashed var(--color-primary);
      .delete {
        display: block;
      }
    }
    img {
      height: 64px;
      vertical-align: top;
      max-width: 100%;
      object-fit: contain;
    }
  }
  .logoHeightSet {
    width: 100%;
    display: flex;
    align-items: center;
    margin-top: var(--space-4);
    height: 36px;
    .contentText {
      font-size: var(--font-md);
      color: var(--color-text-title);
    }
    .ming.Slider {
      width: 100%;
      padding: 0;
    }
    .logoHeightNumInput {
      box-sizing: border-box;
      width: 50px;
      margin-left: 2px;
      height: 36px;
      line-height: 36px;
      padding: 0 var(--space-2);
      border: 1px solid transparent;
      border-radius: var(--radius-sm);
      background: var(--color-background-secondary);
      color: var(--color-text-primary);
      font-size: var(--font-sm);
      text-align: center;
      flex-shrink: 0;
      &:focus {
        outline: none;
        border-color: var(--color-primary);
        background: var(--color-background-primary);
      }
      &:focus-visible {
        box-shadow: 0 0 0 2px var(--color-primary-focus-outer);
      }
    }
  }
  .pageMode {
    li {
      .iconBox {
        width: 80px;
        height: 58px;
        background: var(--color-background-secondary);
        border-radius: var(--radius-sm);
        position: relative;
        background: url(${cbg}) no-repeat;
        background-size: contain;
        i {
          padding: 1px;
          position: absolute;
          right: -9px;
          top: -9px;
          background: var(--color-background-primary);
          border-radius: 50%;
        }
      }
      &.rightIconBox {
        .iconBox {
          background: url(${rbg}) no-repeat;
          background-size: contain;
        }
      }
      &.current,
      &:hover {
        .iconBox {
          background: url(${cCbg}) no-repeat;
          background-size: contain;
        }
        &.rightIconBox {
          .iconBox {
            background: url(${rCbg}) no-repeat;
            background-size: contain;
          }
        }
      }
      &.current {
        .iconBox {
          box-shadow: none;
        }
      }
      &:hover {
        .iconBox {
          box-shadow: var(--shadow-lg);
        }
      }
    }
  }
  .bgTypeUl {
    .bgTypeUlLi {
      height: 36px;
      padding: 0 var(--space-5);
      background: var(--color-background-primary);
      border: 1px solid var(--color-background-secondary);
      border-radius: 0px var(--radius-sm) var(--radius-sm) 0px;
      line-height: 34px;
      text-align: center;
      margin-right: -1px;
      &:nth-child(1) {
        border-radius: var(--radius-sm) 0px 0px var(--radius-sm);
      }
      &.current {
        background: var(--color-primary-solid);
        color: var(--color-white);
        position: relative;
        z-index: 1;
      }
    }
  }
  .colorLi {
    width: 28px;
    height: 28px;
    border-radius: 50%;
    margin-right: 14px;
    text-align: center;
    line-height: 28px;
    vertical-align: top;
    transition: all 0.4s ease;
    margin-top: 14px;
    &:hover,
    &.current {
      transform: scale(1.22);
    }

    .check {
      color: var(--color-white);
      vertical-align: middle;
      font-size: var(--font-xl);
    }
  }
  .upload_imageBg {
    padding: 0 var(--space-4);
    background: var(--color-primary-transparent);
    border-radius: var(--radius-sm);
    color: var(--color-primary-text);
    display: inline-block;
    height: 44px;
    line-height: 44px;
    min-width: 240px;
    font-weight: 500;
    &:hover {
      background: var(--color-primary-transparent);
    }
  }
  .hideUploadBgTxt {
    color: var(--color-text-tertiary);
    a {
      color: var(--color-primary-text);
    }
  }
  .loginDemo {
    position: fixed;
    left: 0;
    top: 50px;
    bottom: 0;
    right: 640px;
  }
`;
export const WrapDemo = styled.div`
  @media (max-width: 1000px) {
    display: none;
  }
  display: flex;
  background-color: var(--color-background-tertiary);
  width: calc(100% - 64px);
  height: 80%;
  border-radius: var(--radius-md);
  position: relative;
  left: 50%;
  top: 46%;
  transform: translate(-50%, -50%);
  background-repeat: no-repeat;
  background-size: cover;
  overflow: auto;
  .backImageUrl {
    flex: 1;
    background-repeat: no-repeat;
    background-size: cover;
    background-position: center center;
  }
`;
export const WrapCon = styled.div`
  background: var(--color-background-primary);
  width: 50%;
  padding: 50px;
  p {
    margin: 0;
    padding: 0;
  }
  img {
    max-width: 100%;
    object-fit: contain;
  }
  .logoImageUrlIcon {
    width: 40px;
    height: 40px;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: var(--radius-sm);
    div {
      height: 28px;
    }
  }
  &.isCenterCon {
    padding: var(--space-8) var(--space-8) 40px;
    width: 320px;
    box-shadow: var(--shadow-sm);
    border-radius: var(--radius-sm);
    position: absolute;
    left: 50%;
    top: 50%;
    transform: translate(-50%, -50%);
  }
  .pageTitleDeme {
    font-size: var(--font-lg);
    font-weight: 600;
  }

  .txtMobilePhone {
    max-width: 360px;
    height: 32px;
    background: var(--color-background-secondary);
    border-radius: var(--radius-sm);
    max-width: 100%;
  }
  .loginBtn {
    max-width: 360px;
    width: 100%;
    height: 32px;
    background: var(--color-primary-transparent);
    opacity: 1;
    border-radius: var(--radius-sm);
  }
  &.isR {
    .btnCon {
      max-width: 360px;
      margin: 0 auto;
      padding-top: 90px;
    }
  }
`;
