export interface ModalEscCloseEntry {
  id: number;
  className?: string | undefined;
  index: number;
  fn: (event: KeyboardEvent) => void;
}

export interface RegisterModalEscCloseOptions {
  open?: boolean | undefined;
  className?: string | undefined;
  fn: (event: KeyboardEvent) => void;
}

export function registerModalEscClose({
  open,
  className,
  fn,
}: RegisterModalEscCloseOptions): (() => void) | undefined {
  if (!open || typeof window === 'undefined' || !window.closeFns) return undefined;

  const id = Math.random() * Math.random();
  window.closeindex = (window.closeindex || 0) + 1;
  window.closeFns[id] = {
    id,
    className,
    index: window.closeindex,
    fn,
  };

  return () => {
    if (window.closeFns) {
      delete window.closeFns[id];
    }
  };
}
