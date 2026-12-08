import _ from 'lodash';
import { noWriteTypes } from './config';
import type { FormControl } from 'src/utils/controlTypes';

//根据分段id 处理呈现数据
export const formatControlsBySectionId = (controls: any) => {
  let list: any[] = [];
  const data = controls.filter((o: FormControl) => !o.sectionId);
  const dataChild = controls.filter((o: FormControl) => !!o.sectionId);
  data.map((o: any) => {
    list = list.concat([o, ...dataChild.filter((it: any) => it.sectionId === o.controlId)]);
  });
  return list.sort((a, b) => (a.row! * 10 + a.col! > b.row! * 10 + b.col! ? 1 : -1));
};

export const formatControlsChildBySectionId = (controls: any) => {
  const sectionIds = getSectionId(controls);
  const list: FormControl[] = [];
  controls.map((o: FormControl) => {
    if (sectionIds.includes(o.controlId) || !o.sectionId) {
      list.push(o);
    }
  });
  list.forEach(o => {
    o.child = controls
      .filter((it: FormControl) => it.sectionId === o.controlId)
      .sort((a: any, b: any) => (a.row! * 10 + a.col! > b.row! * 10 + b.col! ? 1 : -1));
  });
  return list.sort((a, b) => (a.row! * 10 + a.col! > b.row! * 10 + b.col! ? 1 : -1));
};

//根据分段id
export const getSectionId = (controls: any) => {
  const sectionIds = _.uniq(controls.map((o: FormControl) => o.sectionId).filter((o: any) => !!o));
  return sectionIds;
};

export const getRealData = (control: any, controls: FormControl[], allControls: FormControl[], isAdd: boolean) => {
  //自身是子集
  if (control.sectionId) {
    //新增
    if (isAdd) {
      let parent = controls.find((o: FormControl) => o.controlId === control.sectionId);

      //已存在父级
      if (parent) {
        return controls.concat([control]);
      } else {
        return controls.concat([allControls.find((o: FormControl) => o.controlId === control.sectionId), control]);
      }
    } else {
      //删减
      let childs = controls.filter((o: FormControl) => o.sectionId === control.sectionId);

      //只剩唯一子集，则包括父级一起删除
      if (childs.length <= 1) {
        return controls.filter((o: FormControl) => o.controlId !== control.controlId && o.controlId !== control.sectionId);
      } else {
        return controls.filter((o: FormControl) => o.controlId !== control.controlId);
      }
    }
  } else {
    //不是子集
    let childs = allControls.filter((o: FormControl) => (o.sectionId ? o.sectionId === control.controlId : false));

    if (isAdd) {
      return controls.concat([control, ...childs]);
    } else {
      //删减
      return controls.filter((o: FormControl) => ![...childs.map(it => it.controlId), control.controlId].includes(o.controlId));
    }
  }
};

export const canNotForCustomWrite = (o: any) => {
  return (
    (o.type === 29 && !['1', '3', '5'].includes(_.get(o, 'advancedSetting.showtype'))) || //多表关联的标签页,不支持"填写指定字段"
    (o.type === 51 && !['1', '3'].includes(_.get(o, 'advancedSetting.showtype')))
  ); //查询记录表格类,不支持"填写指定字段"
};

//
export const isOnlyRead = (type: any) => {
  return noWriteTypes.indexOf(type) >= 0;
};

export const getFormatCustomWriteData = (o: any) => {
  return {
    controlId: o.controlId,
    type: noWriteTypes.indexOf(o.type) >= 0 ? 1 : o.required ? 3 : 2, //1：只读 2：填写 3：必填
  };
};
