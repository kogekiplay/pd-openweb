interface WorkflowSocket {
  on(event: string, handler: (data: ApiPayload) => void): unknown;
  off(event: string, handler: (data: ApiPayload) => void): unknown;
}

export function createSocketSubscription(event: string, createHandler: () => (data: ApiPayload) => void) {
  const subscriptions = new WeakMap<WorkflowSocket, { users: number; handler: (data: ApiPayload) => void }>();

  return (socket: WorkflowSocket | undefined) => {
    if (!socket) return undefined;
    let subscription = subscriptions.get(socket);
    if (!subscription) {
      subscription = { users: 0, handler: createHandler() };
      socket.on(event, subscription.handler);
      subscriptions.set(socket, subscription);
    }
    const activeSubscription = subscription;
    activeSubscription.users++;
    let released = false;
    return () => {
      if (released) return;
      released = true;
      if (--activeSubscription.users === 0) {
        socket.off(event, activeSubscription.handler);
        subscriptions.delete(socket);
      }
    };
  };
}
