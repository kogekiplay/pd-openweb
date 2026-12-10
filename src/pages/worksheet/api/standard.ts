interface RequestOptions {
  action?: string | undefined;
  controller?: string | undefined;
  data?: ApiArgs | undefined;
  abortController?: AbortController | undefined;
}

interface PendingRequest {
  options: RequestOptions;
  resolve: (result: unknown) => void;
  reject: (error: unknown) => void;
}

interface RequestQueue {
  queue: PendingRequest[];
  concurrentRequests: number;
  cache?: Record<string, unknown> | undefined;
}

function mdPost({ action, controller, data, abortController }: RequestOptions = {}) {
  return window.mdyAPI(controller, action, data, { abortController });
}

export class RequestPool {
  declare maxConcurrentRequests: number;

  declare abortController: AbortController | undefined;

  queues: Record<string, RequestQueue> = {};
  constructor({ abortController, maxConcurrentRequests = 3 }: { abortController?: AbortController | undefined; maxConcurrentRequests?: number } = {}) {
    this.abortController = abortController;
    this.maxConcurrentRequests = maxConcurrentRequests;
    this.init();
  }
  init() {
    const { abortController } = this;

    if (abortController) {
      abortController.signal.addEventListener('abort', () => {
        // destroy
      });
    }
  }
  enqueue(key: string, request: PendingRequest) {
    if (!this.queues[key]) {
      this.queues[key] = {
        queue: [],
        concurrentRequests: 0,
      };
    }

    const queue = this.queues[key]!;
    queue.queue.push(request);
    this.processQueue(key);
  }

  dequeue(key: string) {
    const queue = this.queues[key]!;
    return queue.queue.shift();
  }

  processQueue(key: string) {
    const queue = this.queues[key]!;

    if (queue.concurrentRequests === 0) {
      queue.cache = undefined;
    }

    if (queue.concurrentRequests >= this.maxConcurrentRequests || queue.queue.length === 0) {
      return;
    }

    const request = this.dequeue(key)!;
    this.sendRequest(key, request);
  }

  sendRequest(key: string, request: PendingRequest) {
    const queue = this.queues[key]!;
    queue.concurrentRequests++;
    const requestKey = JSON.stringify(request.options);

    if (queue && queue.cache && queue.cache[requestKey]) {
      request.resolve(queue.cache[requestKey]);
      queue.concurrentRequests--;
      this.processQueue(key);
      return;
    }

    mdPost(request.options)
      .then((data: unknown) => {
        if (!queue.cache) {
          queue.cache = {};
        }

        queue.cache[requestKey] = data;
        request.resolve(data);
      })
      .catch((error: unknown) => {
        request.reject(error);
      })
      .finally(() => {
        queue.concurrentRequests--;
        this.processQueue(key);
      });
  }
  fetch({ action, controller, data, abortController }: RequestOptions = {}) {
    return new Promise((resolve, reject) => {
      this.enqueue(controller! + action!, {
        resolve,
        reject,
        options: {
          action,
          controller,
          data,
          abortController,
        },
      });
    });
  }
}

export function createRequestPool({
  abortController,
}: {
  abortController?: AbortController | undefined;
  /**
   * 调用方传得到，但【这里没有往下透】—— new RequestPool 只收了 abortController，
   * 所以并发数始终是 RequestPool 的默认值 3。
   * 透下去会真的把并发从 3 提到 6，是线上请求量的变化，不在类型改造的范围里，
   * 留给单独评估。（当前唯一传它的地方：ChildTable/redux/actions 的 setRowsFromStaticRows）
   */
  maxConcurrentRequests?: number | undefined;
} = {}) {
  const requestPool = new RequestPool({ abortController });
  return {
    getRowDetail(data: ApiArgs) {
      const controller = 'Worksheet';
      const action = 'GetRowDetail';
      return requestPool.fetch({
        action,
        controller,
        data,
        abortController,
      });
    },
    getFilterRowsByQueryDefault(data: ApiArgs) {
      const controller = 'Worksheet';
      const action = 'GetFilterRowsByQueryDefault';
      return requestPool.fetch({
        action,
        controller,
        data,
        abortController,
      });
    },
  };
}
