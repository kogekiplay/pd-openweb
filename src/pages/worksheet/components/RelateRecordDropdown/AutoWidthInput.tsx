import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent, ComponentPropsWithoutRef, RefObject } from 'react';
import _ from 'lodash';
import PropTypes from 'prop-types';
import styled from 'styled-components';

const Input = styled.input`
  border: none;
  padding: 0;
  margin: 0 10px;
  background: transparent;
  font-size: var(--font-xs);
  max-width: 100%;
  max-width: calc(100% - 30px);
`;

function getWidth(value: unknown) {
  if (!value || !_.isString(value)) {
    return 4;
  }

  let width = 4;
  const span = document.createElement('span');
  span.setAttribute('style', 'position: absolute; font-size: var(--font-xs); left: -10000px; top: -10000px');
  span.innerText = value;
  document.body.appendChild(span);
  width = span.offsetWidth;
  document.body.removeChild(span);
  return width;
}

type Props = Omit<ComponentPropsWithoutRef<'input'>, 'onChange' | 'height'> & {
  maxWidth?: number | undefined;
  height?: number | undefined;
  mountRef?: ((ref: RefObject<HTMLInputElement | null>) => void) | undefined;
  onChange?: ((value: string) => void) | undefined;
};

export default function AutoWidthInput(props: Props) {
  const { value, height, placeholder = '', mountRef = () => {}, onChange = () => {}, ...rest } = props;
  const [width, setWidth] = useState(4);
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    setWidth(getWidth(value));
  }, [value]);
  useEffect(() => {
    if (ref && ref.current) {
      setTimeout(() => {
        if (ref.current) ref.current.focus();
      }, 10);
      mountRef(ref);
    }
  }, []);
  return (
    <Input
      ref={ref}
      placeholder={placeholder}
      value={value}
      style={{ width: width + 2, lineHeight: `${height || 34}px` }}
      onChange={(e: ChangeEvent<HTMLInputElement>) => {
        onChange(e.target.value);
      }}
      {...rest}
    />
  );
}

AutoWidthInput.propTypes = {
  maxWidth: PropTypes.number,
  height: PropTypes.number,
  mountRef: PropTypes.func,
  onChange: PropTypes.func,
};
