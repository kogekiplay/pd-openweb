type VariableTreeItem = { key: string; name: string | undefined; pid: string; hasChild: boolean };

export const formatVarList = <T extends { name: string }>(list: T[]) => {
  let resultList: (VariableTreeItem & Partial<T>)[] = [];
  list.forEach(el => {
    const nameArr = el.name.split('.');

    for (let i = 0; i < nameArr.length; i++) {
      const key = nameArr.slice(0, i + 1).join('.');
      const hasChild = i !== nameArr.length - 1;
      const varItem = hasChild ? {} : el;

      if (!resultList.filter(item => item.key === key).length) {
        resultList.push({
          key,
          name: nameArr[i],
          pid: i === 0 ? '' : nameArr.slice(0, i).join('.'),
          hasChild,
          ...(varItem as Partial<T>),
        });
      }
    }
  });
  return resultList;
};
