import type { CSSProperties, ReactNode } from 'react';
import { useEffect, useState } from 'react';
import { bool, node, number, shape } from 'prop-types';
import styled from 'styled-components';

interface MotionProps {
  style?: CSSProperties;
  visible?: boolean;
  children?: ReactNode;
  animateOffset?: number;
  duration?: number;
}

const Con = styled.div`
  ${({ animateOffset = 63, duration }) => `
  transform: translateY(-${animateOffset}px);
  transition: transform ${duration}ms ease;
  &.active {
    transform: translateY(0px);
  }`}
`;

export default function DropMotion(props: MotionProps) {
  const { style = {}, visible, children, animateOffset, duration = 300 } = props;
  const [childrenVisible, setChildrenVisible] = useState(visible);
  useEffect(() => {
    const timer = setTimeout(() => setChildrenVisible(visible), visible ? 0 : duration);
    return () => clearTimeout(timer);
  }, [visible, duration]);
  return (
    <Con className={visible ? 'active' : ''} style={style} animateOffset={animateOffset} duration={duration}>
      {childrenVisible && children}
    </Con>
  );
}

DropMotion.propTypes = {
  visible: bool,
  duration: number,
  animateOffset: number,
  children: node,
  style: shape({}),
};
