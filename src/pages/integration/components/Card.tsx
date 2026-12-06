import type { ComponentProps, MouseEventHandler, ReactNode } from 'react';
import cx from 'classnames';
import styled from 'styled-components';
import ConnectAvator from './ConnectAvator';

const Wrap = styled.div(
  ({ w }) => `
  width: ${w < 320 ? 320 : w}px;
  // height: 220px;
  background: var(--color-background-primary);
  border: 1px solid var(--color-border-secondary);
  border-radius: var(--radius-md);
  padding: var(--space-6) var(--space-6) 0 var(--space-6);
  margin: 0 var(--space-6) var(--space-6) 0;
  box-sizing: border-box;
  &.mMargin {
    margin: 0 0 var(--space-6) 0;
  }
  &:hover{
    box-shadow: var(--shadow-md);
  }
  .cardDes {
    height: 30px;
    .imgCon {
      width: 32px;
      height: 32px;
      background: var(--color-overlay-ink-10);
      border-radius: 50%;
      overflow: hidden;
      line-height: 32px;
      text-align: center;
      font-size: var(--font-lg);
    }
    .addConnect {
      width: 66px;
      height: 30px;
      background: var(--color-primary-transparent);
      border-radius: var(--radius-pill);
      color: var(--color-primary-text);
      text-align: center;
      line-height: 30px;
    }
  }
  .des{
    .title {
      font-weight: 600;
    }
    .txt {
      display: -webkit-box;
      -webkit-box-orient: vertical;
      -webkit-line-clamp: 2;
      height: 40px;
      margin:0;
      overflow: hidden;
    }
  }
`,
);

type CardProps = Partial<ComponentProps<typeof ConnectAvator>> & {
  w: number;
  i: number;
  onClick?: MouseEventHandler<HTMLDivElement> | undefined;
  name?: ReactNode;
  explain?: ReactNode;
  installCount?: number | undefined;
  apiCount?: number | undefined;
};

function Card(props: CardProps) {
  let n = Math.floor(props.w / (320 + 24)) < 1 ? 1 : Math.floor(props.w / (320 + 24)); //一行几个
  return (
    <Wrap
      w={Math.floor((props.w - 24 * (n - 1)) / n)}
      className={cx('InlineBlock', {
        mMargin: props.i % n === 0,
      })}
      onClick={props.onClick}
    >
      <div className="flexRow cardDes">
        <div className="flex">
          <ConnectAvator {...props} width={32} size={22} />
        </div>
        <span className="addConnect Hand">{_l('安装')}</span>
      </div>
      <div className="des mTop20">
        <p className="title breakAll Font20 overflow_ellipsis">{props.name}</p>
        <p className="txt mTop8 textSecondary breakAll" style={{ WebkitBoxOrient: 'vertical' }}>
          {props.explain}
        </p>
        <p className="tipTxt textSecondary mTop20 breakAll overflow_ellipsis">
          {_l('%0 次安装·包含 %1 API', props.installCount || 0, props.apiCount)}
        </p>
      </div>
    </Wrap>
  );
}

export default Card;
