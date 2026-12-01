import { createContext } from 'react';
import type { CSSProperties, HTMLAttributes, ReactNode, Ref } from 'react';

export interface IconRendererParams {
  icon?: string | undefined;
  hint?: string | undefined;
  fontClass: string;
  prefix: string;
  type: string;
  className?: string | undefined;
  style?: CSSProperties | undefined;
  title?: string | undefined;
  otherProps: HTMLAttributes<HTMLElement> & {
    hint?: string | undefined;
    fontClass?: string | undefined;
    prefix?: string | undefined;
    ref?: Ref<HTMLElement> | undefined;
  };
}

export type IconRenderer = (params: IconRendererParams) => ReactNode | null | undefined;

export const IconRendererContext = createContext<IconRenderer | null>(null);
