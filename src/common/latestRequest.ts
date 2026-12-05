type AbortableRequest = { abort?: () => void };

export function createLatestRequest() {
  let current: AbortableRequest | undefined;
  return {
    cancel() {
      const previous = current;
      current = undefined;
      previous?.abort?.();
    },
    start(request: AbortableRequest) {
      const previous = current;
      current = request;
      previous?.abort?.();
      return {
        isCurrent: () => current === request,
        finish: () => {
          if (current === request) current = undefined;
        },
      };
    },
  };
}
