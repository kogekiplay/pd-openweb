export function preventWidgetResizeRedrawRecursion<Args extends unknown[]>(widgetResize: {
  redrawSelectedResizer: (...args: Args) => void;
}) {
  const originalRedrawSelectedResizer = widgetResize.redrawSelectedResizer;
  let isRedrawing = false;

  widgetResize.redrawSelectedResizer = function (...args: Args): void {
    if (isRedrawing) return;

    isRedrawing = true;
    try {
      return originalRedrawSelectedResizer.apply(this, args);
    } finally {
      isRedrawing = false;
    }
  };
}
