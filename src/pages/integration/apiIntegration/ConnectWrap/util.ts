//计算节点数据
export const getNodeList = <Node extends { nextId?: string | undefined; typeId?: number | string | undefined }>(res?: {
  flowNodeMap?: Record<string, Node> | undefined;
  startEventId?: string | undefined;
} | null) => {
  let l: Node[] = [];
  if (!res || !res.flowNodeMap) return l;

  const getList = (startEventId?: string) => {
    let data = res!.flowNodeMap![startEventId!];
    if (!data) return;
    l.push(data);
    if (res!.flowNodeMap![data.nextId!]) {
      getList(data.nextId);
    }
  };

  getList(res.startEventId);
  return l;
};
