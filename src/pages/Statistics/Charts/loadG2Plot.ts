let g2plotPromise: Promise<typeof import('@antv/g2plot')> | undefined;

const loadG2Plot = (): Promise<ApiPayload> => {
  if (!g2plotPromise) {
    g2plotPromise = import('@antv/g2plot').catch(error => {
      g2plotPromise = undefined;
      throw error;
    });
  }

  return g2plotPromise;
};

export default loadG2Plot;
