import _ from 'lodash';
import { htmlEncodeReg } from 'src/utils/common';

interface DepartmentNode {
  id?: string | undefined;
  departmentId?: string | undefined;
  departmentName?: string | undefined;
  name?: string | undefined;
  disabled?: boolean | undefined;
  subDepartments?: DepartmentNode[] | undefined;
}
interface DepartmentSearchResult extends Omit<DepartmentNode, 'name'> {
  name?: string;
  parent?: { name?: string | undefined } | undefined;
  subs?: DepartmentSearchResult[] | undefined;
}
type DepartmentId = DepartmentNode['departmentId'] | number;
type DepartmentDirectoryEntry<T extends DepartmentNode> = T & { departmentId?: string; departmentName?: string };
interface DepartmentParentLookup {
  (data: readonly DepartmentNode[], id: string): string[];
  (data: readonly DepartmentNode[] | null | undefined, id?: DepartmentId): DepartmentNode['departmentId'][] | undefined;
}
type DepartmentMatcher = (id: DepartmentId, node: DepartmentNode) => boolean;
type DepartmentBranch = DepartmentNode | DepartmentNode[] | null | undefined;

interface TreeUpdate {
  departments: DepartmentNode[];
  departmentId: DepartmentId;
  parentId?: DepartmentId;
  updateDataInfo?: Partial<DepartmentNode> | undefined;
  type: string;
}

const keyName = 'departmentId';
const childCollectionName = 'subDepartments';

export const defaultMatcher = (id: DepartmentId, node: DepartmentNode) => {
  return node[keyName] === id;
};

export const findNode = (node: DepartmentNode, filter: DepartmentId, matcher: DepartmentMatcher): boolean | number | undefined => {
  return (
    matcher(filter, node) ||
    (node[childCollectionName] &&
      node[childCollectionName].length &&
      !!_.find(node[childCollectionName], child => findNode(child, filter, matcher)))
  );
};

export const filterTree = (node: DepartmentNode, filter: DepartmentId, matcher = defaultMatcher): DepartmentNode => {
  if (matcher(filter, node) || !node[childCollectionName]) return node;
  const filtered = node[childCollectionName]
    .filter(child => findNode(child, filter, matcher))
    .map(child => filterTree(child, filter, matcher));
  return Object.assign({}, node, {
    [childCollectionName]: filtered,
  });
};

export const getDepartmentById = (node: DepartmentNode, filter: DepartmentId, matcher = defaultMatcher) => {
  const runner = (result: DepartmentNode | null, node: DepartmentBranch): DepartmentNode | null => {
    if (result || !node) return result;
    if (matcher(filter, node as DepartmentNode)) {
      return (result = node as DepartmentNode);
    }

    return runner(null, (node as DepartmentNode)[childCollectionName]) || _.reduce(node as DepartmentNode[], runner, result);
  };

  return runner(null, node);
};

export const convertDepartmentToDict = (tree: DepartmentBranch) => {
  let data: Record<string, DepartmentNode> = {};

  const runner = (node: DepartmentBranch): DepartmentNode[] | void => {
    if (!node) return;
    if (_.isArray(node)) {
      _.each(node, runner);
    }

    // node validate
    if ((node as DepartmentNode)[keyName] !== undefined) {
      data = {
        ...data,
        [(node as DepartmentNode)[keyName]!]: node as DepartmentNode,
      };
      return runner((node as DepartmentNode)[childCollectionName]);
    }
  };

  runner(tree);
  return data;
};

export const getParentDepartments = (node: DepartmentNode, filter: DepartmentId, matcher = defaultMatcher) => {
  const arr: DepartmentNode[] = [];
  const tree = filterTree(node, filter, matcher);

  const runner = (node: DepartmentBranch): DepartmentNode[] | void => {
    let lastNode: DepartmentNode = arr[arr.length - 1] || {};
    if (!node || lastNode[keyName] === filter) return undefined;
    if (_.isArray(node)) {
      return _.each(node, runner);
    }

    arr.push(node);
    return runner((node as DepartmentNode)[childCollectionName]);
  };

  runner(tree);
  return arr;
};

export const formatSearchDeptData = (data: DepartmentSearchResult[], keywords: string) => {
  const departments = ([] as DepartmentSearchResult[]).concat(data);
  const result: (DepartmentSearchResult & { departmentName: string })[] = [];
  departments.forEach(dept => {
    const children = dept.subs || [];
    const parent = dept.parent || {};
    const parentName = htmlEncodeReg(parent.name!);
    const nameArr: string[] = [];
    let curName = htmlEncodeReg(dept.name!);
    let _curName = curName;

    if (parentName) {
      nameArr.push('<span title="' + parentName + '">' + parentName + '</span>');
    }

    if (keywords) {
      const regExp = new RegExp(htmlEncodeReg(keywords), 'g');
      curName = curName.replace(regExp, '<span class="colorPrimary">' + keywords + '</span>');
    }

    nameArr.push('<span title="' + _curName + '">' + curName + '</span>');
    result.push(
      Object.assign({}, dept, {
        departmentName: nameArr.join(''),
      }),
    );
    children.forEach(child => {
      const childName = htmlEncodeReg(child.name!);
      result.push(
        Object.assign({}, child, {
          departmentName: _.union(nameArr, ['<span title="' + childName + '">' + childName + '</span>']).join(''),
        }),
      );
    });
  });
  return result;
};

/**
 * 获取扁平化部门数据
 * @param {*} departmentArr
 * @returns
 */
export const getFlatDepartments = <T extends DepartmentNode>(departmentArr: T[] = []) => {
  let departments: Record<string, T> = {};

  const func = (data: T[]) => {
    departments = _.merge(departments, _.keyBy(data, 'departmentId'));
    data.forEach(item => {
      if (item.subDepartments && !_.isEmpty(item.subDepartments)) {
        func(item.subDepartments as T[]);
      }
    });
  };

  func(departmentArr);

  return departments as Record<string, DepartmentDirectoryEntry<T>>;
};

// 获取当前departmentId的所有的父节点ID
export const getParentsId = ((data: readonly DepartmentNode[], id?: DepartmentId): DepartmentNode['departmentId'][] | void => {
  for (var i in data) {
    if (data[i]!.departmentId == id) {
      return [data[i]!.departmentId];
    }

    if (data[i]!.subDepartments) {
      var ro = getParentsId(data[i]!.subDepartments!, id);
      if (ro !== undefined) {
        return (ro as DepartmentNode['departmentId'][]).concat(data[i]!.departmentId);
      }
    }
  }
}) as DepartmentParentLookup;

/**
 * 删除某个节点
 * @param {Array} treeData 部门树数据
 * @param {string|number} departmentId 要删除的部门ID
 * @returns {Array} 删除后的部门树数据
 */
export const filterDeleteTreeData = (treeData: DepartmentNode[] = [], departmentId: DepartmentId) => {
  if (_.isEmpty(treeData) || !departmentId) {
    return [];
  }

  const clonedData = _.cloneDeep(treeData);

  // 递归删除函数
  const removeNode = (departments: DepartmentNode[]): DepartmentNode[] => {
    return _.chain(departments)
      .filter(dept => dept && dept.departmentId !== departmentId)
      .map(dept => {
        if (dept.subDepartments && _.isArray(dept.subDepartments)) {
          const filteredSubs = removeNode(dept.subDepartments);

          // 如果子部门为空，则移除该属性
          if (filteredSubs.length === 0) {
            return _.omit(dept, 'subDepartments');
          }

          return { ...dept, subDepartments: filteredSubs };
        }

        return dept;
      })
      .value();
  };

  return removeNode(clonedData);
};

/**
 * 根据 departmentId 和 newDepartments 获取父节点
 * @param {Array} newDepartments - 部门树数据
 * @param {string|number} departmentId - 要查找的部门ID
 * @returns {Object|null} 返回父节点对象，如果没有父节点则返回 null
 */
export const getParentNode = (newDepartments: DepartmentNode[] | undefined, departmentId: DepartmentId) => {
  if (!newDepartments || !_.isArray(newDepartments) || !departmentId) {
    return null;
  }

  const findParent = (departments: DepartmentNode[], targetId: DepartmentId): DepartmentNode | null => {
    for (let i = 0; i < departments.length; i++) {
      const dept = departments[i]!;

      // 判断当前部门是否有子部门
      if (dept.subDepartments && Array.isArray(dept.subDepartments)) {
        // 判断子部门中是否包含目标部门
        const hasTargetInChildren = dept.subDepartments.some(child => child.departmentId === targetId);

        if (hasTargetInChildren) {
          return dept; // 找到父节点
        }

        // 递归查找更深层的子部门
        const result = findParent(dept.subDepartments, targetId);

        if (result) {
          return result;
        }
      }
    }

    return null;
  };

  return findParent(newDepartments, departmentId);
};

// 获取当前节点路径
const getCurrentPath = (path: string | undefined) => {
  return (path || '')
    .split('-')
    .map((item, index: number) => {
      if (index == 0) {
        return `[${item}]`;
      } else {
        return `.subDepartments[${item}]`;
      }
    })
    .join('');
};

/**
 * 停用/恢复所有的子部门
 * @param {*} departments 当前部门树数据
 * @param {*} disabled 停用状态
 * @returns {Object} 返回更新后的部门树数据
 */

const disabledChildren = (departments: DepartmentNode[] | undefined, disabled: boolean): DepartmentNode[] | void => {
  if (!departments) return;

  return _.map(departments, dept => {
    if (dept.subDepartments && dept.subDepartments.length) {
      return { ...dept, disabled, subDepartments: disabledChildren(dept.subDepartments, disabled) as DepartmentNode[] | undefined };
    }

    return { ...dept, disabled };
  });
};

/**
 * 更新部门树数据
 * @param {*} departments 当前部门树数据
 * @param {*} departmentId 新增/修改/删除的部门ID
 * @param {*} parentId 新增/修改/删除的部门父ID
 * @param {*} updateDataInfo 新增/修改/删除的部门数据
 * @param {*} type 新增/修改/删除
 * @param {*} showDisabledDepartment 停用当前部门
 * @returns {Object} 返回更新后的部门树数据和展开的节点
 */
export const updateTreeData = ({ departments, departmentId, parentId, updateDataInfo, type }: TreeUpdate) => {
  let path: Record<string, string> = {}; // 所有节点路径
  let arr = _.cloneDeep(departments);

  // 获取所有节点id对应路径
  const getPath = (arr: DepartmentNode[], index = '') => {
    (arr || []).forEach((item, i) => {
      const pathIndex = index !== '' ? `${index}-${i}` : i.toString();
      path[item.departmentId!] = pathIndex;
      if (item.subDepartments && item.subDepartments.length) {
        getPath(item.subDepartments, pathIndex);
      }
    });
  };

  getPath(arr);
  // 获取当前编辑的部门path
  let currentEditPath = getCurrentPath(path[departmentId!]);
  // 获取当前修改节点
  let currentEditNode = { ..._.get(arr, currentEditPath), ...updateDataInfo };
  // 获取父节点path
  let parentPath = currentEditPath.replace(/.subDepartments\[\d{1,}\]$/g, '');
  // 获取父节点
  let parentNode = currentEditPath === parentPath ? {} : _.get(arr, parentPath);

  // 创建部门
  if (type === 'create' && !parentNode) {
    return arr;
  }

  // 删除部门
  if (type === 'delete') {
    arr = filterDeleteTreeData(arr, departmentId);
    return arr;
  }

  // 编辑 && 不改变父节点
  if (_.includes(['updateDisabled', 'edit'], type) && parentNode.departmentId === parentId) {
    _.update(arr, currentEditPath, data => ({
      ...data,
      ...updateDataInfo,
      subDepartments:
        type === 'updateDisabled'
          ? disabledChildren(data.subDepartments, updateDataInfo!.disabled!)
          : data.subDepartments,
    }));
  }

  // 编辑 && 改变父节点
  if (type === 'edit' && parentNode.departmentId !== parentId) {
    if (!parentId) {
      arr = filterDeleteTreeData(arr, departmentId);
      arr = arr.concat(currentEditNode);
    } else {
      arr = filterDeleteTreeData(arr, departmentId);
      path = {};
      getPath(arr);

      const newParentPathValue = path[parentId];

      if (_.isUndefined(newParentPathValue)) {
        return arr;
      }

      const newParentPath = getCurrentPath(newParentPathValue);
      _.update(arr, newParentPath, data => {
        const subDepartments = (data && data.subDepartments) || [];

        return {
          ...data,
          subDepartments: [...subDepartments, { ...currentEditNode, ...updateDataInfo }],
        };
      });
    }
  }

  return arr;
};
