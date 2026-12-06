let g2plotPromise;

const loadG2Plot = () => {
  if (!g2plotPromise) {
    g2plotPromise = import('@antv/g2plot').catch(error => {
      g2plotPromise = undefined;
      throw error;
    });
  }

  return g2plotPromise;
};

export default loadG2Plot;
