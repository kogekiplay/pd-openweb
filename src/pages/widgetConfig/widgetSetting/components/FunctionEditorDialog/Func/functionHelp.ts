import _ from 'lodash';

export const functionTypes: Record<string, string> = {
  math: _l('数学函数'),
  date: _l('日期函数'),
  string: _l('文本函数'),
  flow: _l('逻辑函数'),
  advanced: _l('高级函数'),
};

const functionDetailsMap = {
  // date 日期函数
  NETWORKDAY: {
    name: _l('两个日期间的工作日'),
    type: 'date',
    title: _l("计算两个日期间包含的工作日数；输出单位恒定为'天'"),
    des: `<bb>${_l(`NETWORKDAY(开始日期,结束日期,[节假日期1,节假日期2,...])`)}</bb></br>
        <li>${_l(
          `[节假日期组]：使用字段值或固定值指明哪些天是节假日；如果不指定这个参数，系统只会自动排除掉周六及周日`,
        )}</li>
        <b>${_l(`示例：=NETWORKDAY('2021-3-8','2021-3-14',['2021-3-8']) ，结果：4天`)}</b></br>
        ${_l(`计算 2021-3-8 至 2021-3-14 期间的工作日，排除三八妇女节`)}`,
  },
  MINUTE: {
    name: _l('返回分钟数'),
    type: 'date',
    title: _l('返回时间中的分钟数，返回值范围在 0 - 59 之间'),
    des: `<bb>${_l(`MINUTE(日期时间/时间)`)}</bb><br/>
        <b>${_l(`示例：=MINUTE('2021-5-1 11:59') ，结果：59`)}</b><br/>
        ${_l(`返回 2021-5-1 11:59 的分钟数`)}`,
  },
  HOUR: {
    name: _l('返回小时数'),
    type: 'date',
    title: _l('返回时间中的小时数，返回值范围在 0 - 23 之间'),
    des: `<bb>${_l(`HOUR(日期时间/时间)`)}</bb><br/>
        <b>${_l(`示例：=HOUR('2021-5-1 11:59') ，结果：11`)}</b><br/>
        ${_l(`返回 2021-5-1 11:59 的小时数`)}`,
  },
  WEEKDAY: {
    name: _l('返回星期数'),
    type: 'date',
    title: _l('返回日期的星期数，返回值范围在 1 - 7 之间'),
    des: `<bb>${_l(`WEEKDAY(日期时间)`)}</bb><br/>
        <b>${_l(`示例：=WEEKDAY('2021-5-1') ，结果：6`)}</b><br/>
        ${_l(`返回 2021-5-1 的星期数`)}`,
  },
  DAY: {
    name: _l('返回天数'),
    type: 'date',
    title: _l('返回日期的天数，返回值范围在 1 - 31 之间'),
    des: `<bb>${_l(`DAY(日期时间)`)}</bb><br/>
        <b>${_l(`示例：=DAY('2021-5-1') ，结果：1`)}</b><br/>
        ${_l(`返回 2021-5-1 的天数`)}`,
  },
  MONTH: {
    name: _l('返回月份'),
    type: 'date',
    title: _l('返回日期的月份，返回值范围在 1 - 12 之间'),
    des: `<bb>${_l(`MONTH(日期时间)`)}</bb><br/>
        <b>${_l(`示例：=MONTH('2021-5-1') ，结果：5`)}</b><br/>
        ${_l(`返回 2021-5-1 的月份`)}`,
  },
  YEAR: {
    name: _l('返回年份'),
    type: 'date',
    title: _l('返回日期的四位年份'),
    des: `<bb>${_l(`YEAR(日期时间)`)}</bb></br>
        <b>${_l(`示例：=YEAR('2021-5-1') ，结果：2021`)}</b><br/>
      ${_l(`返回 2021-5-1 的年份`)}`,
  },
  DATEADD: {
    name: _l('为日期加减时间'),
    type: 'date',
    title: _l('对某个日期添加/减去一定时间段，再对计算结果设置格式，1代表日期，2代表日期时间'),
    des: `<bb>${_l(`DATEADD(初始日期,计算式,[输出格式])`)}</bb></br>
        <li>${_l(
          `计算式：'+'或'-'代表添加或减去；时间段的单位，'Y'代表年、'M'代表月、'd'代表天、'h'代表小时、'm'代表分钟；也可以添加或减去一个时间字段`,
        )}</li>
        <li>${_l(`[输出格式]：1代表日期格式，2代表日期时间格式；如果不指定这个参数，则默认是类型1`)}</li>
        <b>${_l(`示例：=DATEADD('2008-11-11 12:23','+8h',2) ，结果：2008-11-11 20:23`)}</b></br>
        ${_l(`求 2008-11-11 12:23 8小时后的时间点，结果保持日期时间格式`)}`,
  },
  DATEIF: {
    name: _l('时长'),
    type: 'date',
    title: _l('计算两个日期/时间之间的时长，并精确到年、月、天、小时或分'),
    des: `<bb>${_l(`DATEIF(开始,结束,格式化方式,[输出单位])`)}</bb></br>
        <li>${_l(`格式化方式：1-开始日期00:00结束日期00:00，2-开始日期00:00结束日期24:00`)}</li>
        <li>${_l(`输出单位：'Y'-年；'M'-月；'d'-天；'h'-小时；'m'-分钟；如果不指定这个参数，则默认为'd'`)}</li>
        <b>${_l(`示例：=DATEIF('2021-3-8','2021-3-14',2,'d') ，结果：7天`)}</b></br>
        ${_l(`计算 2021-3-8 至 2021-3-14 期间的时长，精确到天`)}`,
  },
  DATENOW: {
    name: _l('返回当前时间'),
    type: 'date',
    title: _l('返回当前时间'),
    des: `<bb>${_l(`DATENOW()`)}</bb></br>
        <b>${_l(`示例：=DATENOW() ，结果：2008-11-11 12:23`)}</b>`,
  },
  // math 数学函数
  COUNTARRAY: {
    name: _l('计对象数量'),
    type: 'math',
    title: _l('计算人员、部门、多选、子表或关联表的数量'),
    des: `<bb>${_l(`COUNTARRAY(数组类字段)`)}</bb></br>
          <b>${_l(`示例：=COUNTARRAY(工序) ，结果：7`)}</b></br>
        ${_l(`计算名称为"工序"的子表数量（实际有7道工序）`)}`,
  },
  RANDBETWEEN: {
    name: _l('返回随机数'),
    type: 'math',
    title: _l('随机输出指定两个数字之间的一个整数；在新建记录时生成后，值将不再改变'),
    des: `<bb>${_l(`RANDBETWEEN(最小值,最大值)`)}</bb></br>
        <b>${_l(`示例：=RANDBETWEEN(1,10) ，结果：7`)}</b></br>
        ${_l(`随机输出1-10之间的一个数字`)}`,
  },
  ROUNDDOWN: {
    name: _l('向下舍入'),
    type: 'math',
    title: _l('以绝对值减小的方向按指定位数舍入数字'),
    des: `<bb>${_l(`ROUNDDOWN(数值,位数)`)}</bb></br>
      <b>${_l(`示例：=ROUNDDOWN(3.14159265,4) ，结果：3.1415`)}</b></br>
      ${_l(`保留 3.14159265 的四位小数`)}`,
  },
  CEILING: {
    name: _l('按指定倍数向上舍入'),
    type: 'math',
    title: _l('以绝对值增大的方向按指定倍数舍入数字'),
    des: `
    <bb>${_l(`CEILING(数值,基数)`)}</bb></br>
    <b>${_l(`示例：=CEILING(7,3)，结果：9`)}</b></br>
    ${_l(`取最接近7且大于7的3的倍数`)}`,
  },
  FLOOR: {
    name: _l('按指定倍数向下舍入'),
    type: 'math',
    title: _l('以绝对值减小的方向按指定倍数舍入数字'),
    des: `
    <bb>${_l(`FLOOR(数值,基数)`)}</bb></br>
    <b>${_l(`示例：=FLOOR(7,3)，结果：6`)}</b></br>
    ${_l(`取最接近7且小于7的3的倍数`)}`,
  },
  ROUNDUP: {
    name: _l('向上舍入'),
    type: 'math',
    title: _l('以绝对值增大的方向按指定位数舍入数字'),
    des: `<bb>${_l(`ROUNDUP(数值,位数)`)}</bb></br>
        <b>${_l(`示例：=ROUNDUP(3.14159265,4) ，结果：3.1416`)}</b></br>
      ${_l(`保留 3.14159265 的四位小数`)}`,
  },
  ROUND: {
    name: _l('四舍五入'),
    type: 'math',
    title: _l('按指定位数对数字进行四舍五入'),
    des: `<bb>${_l(`ROUND(数值,位数)`)}</bb></br>
        <b>${_l(`示例：=ROUND(3.14159265,4) ，结果：3.1416`)}</b></br>
      ${_l(`保留 3.14159265 的四位小数`)}`,
  },
  MOD: {
    name: _l('求余'),
    type: 'math',
    title: _l('返回两数相除的余数'),
    des: `<bb>${_l(`MOD(被除数,除数)`)}</bb></br>
      <b>${_l(`示例：=MOD(15,4) ，结果：3`)}</b></br>
      ${_l(`计算 15 除以 4 的余数`)}`,
  },
  INT: {
    name: _l('求整'),
    type: 'math',
    title: _l('返回永远小于等于原数字的最接近的整数'),
    des: `<bb>${_l(`INT(数值)`)}</bb></br>
        <b>${_l(`示例：=INT(-3.14159265) ，结果：-4`)}</b></br>
      ${_l(`对 -3.14159265 进行求整`)}`,
  },
  ABS: {
    name: _l('绝对值'),
    type: 'math',
    title: _l('计算数字的绝对值'),
    des: `
        <bb>${_l(`ABS(数值)`)}</bb></br>
        <b>${_l(`示例：=ABS(-7) ，结果：7`)}</b></br>
        ${_l(`求 -7 的绝对值`)}`,
  },
  COUNTA: {
    name: _l('计数'),
    type: 'math',
    title: _l('计算参数中包含非空值的个数'),
    des: `
      <bb>${_l(`COUNTA(数值1,数值2...)`)}</bb></br>
      <b>${_l(`示例：=COUNTA(1月,2月,3月) ，结果：2`)}</b></br>
        ${_l(
          `计算第一季度指标的完成数量，该表有三个检查框对应1、2、3月指标是否完成，名称分别为1月、2月、3月，2月份未完成`,
        )}`,
  },
  COUNTBLANK: {
    name: _l('计空值数'),
    type: 'math',
    title: _l('计算参数中包含的空值个数'),
    des: `
      <bb>${_l(`COUNTBLANK(数值1,数值2...)`)}</bb></br>
      <b>${_l(`示例：=COUNTBLANK(1月,2月,3月) ，结果：1`)}</b></br>
        ${_l(
          `计算第一季度指标的未完成数量，该表有三个检查框对应1、2、3月指标是否完成，名称分别为1月、2月、3月，2月份未完成`,
        )}`,
  },
  PRODUCT: {
    name: _l('乘积'),
    type: 'math',
    title: _l('返回两数相乘的积'),
    des: `
      <bb>${_l(`PRODUCT(数值1,数值2...)`)}</bb></br>
      <b>${_l(`示例：=PRODUCT(15,4) ，结果：60`)}</b></br>
        ${_l(`计算 15 乘以 4 的积`)}`,
  },
  MAX: {
    name: _l('最大值'),
    type: 'math',
    title: _l('返回一组数字中的最大值'),
    des: `
        <bb>${_l(`MAX(数值1,数值2...)`)}</bb></br>
        <b>${_l(`示例：=MAX(10,20,30) ，结果：30`)}</b></br>
        ${_l(`返回10,20,30中最大的数字`)}`,
  },
  MIN: {
    name: _l('最小值'),
    type: 'math',
    title: _l('返回一组数字中的最小值'),
    des: `
      <bb>${_l(`MIN(数值1,数值2...)`)}</bb></br>
      <b>${_l(`示例：=MIN(10,20,30) ，结果：10`)}</b></br>
    ${_l(`返回10,20,30中最小的数字`)}`,
  },
  AVERAGE: {
    name: _l('平均值'),
    type: 'math',
    title: _l('计算参数的平均值'),
    des: `
    <bb>${_l(`AVERAGE(数值1,数值2...)`)}</bb></br>
    <b>${_l(`示例：=AVERAGE(10,20,30) ，结果：20`)}</b></br>
    ${_l(`计算10,20,30的平均值`)}`,
  },
  SUM: {
    name: _l('求和'),
    type: 'math',
    title: _l('计算数字之和'),
    des: `
    <bb>${_l(`SUM(数值1,数值2...)`)}</bb></br>
    <b>${_l(`示例：=SUM(10,20,30) ，结果：60`)}</b></br>
    ${_l(`计算10,20,30的和`)}`,
  },
  NUMBER: {
    name: _l('强制转为数值'),
    type: 'math',
    title: _l('将文本等类型的值转为数值'),
    des: `
    <bb>${_l(`NUMBER(文本)`)}</bb></br>
    <b>${_l(`示例：=NUMBER(IF(TRUE(),'-1','0'))+5，结果：4`)}</b></br>
    ${_l(`将 '-1' 和 5 相加（if输出的结果类型固定为文本）`)}`,
  },
  POWER: {
    name: _l('计算数字的乘幂'),
    type: 'math',
    des: `
    <bb>${_l(`POWER(底数，指数)`)}</bb></br>
    <b>${_l(`示例：=POWER(2,3)，结果：8`)}</b></br>
    ${_l(`计算2的3次方`)}`,
  },
  LOG: {
    name: _l('计算以指定数字为底的对数'),
    type: 'math',
    des: `
    <bb>${_l(`LOG(真数,底数)`)}</bb></br>
    <b>${_l(`示例：=LOG(8,2)，结果：3`)}</b></br>
    ${_l(`计算以2为底8的对数`)}`,
  },
  PI: {
    name: _l('PI函数'),
    type: 'math',
    title: _l('返回 π (pi)（圆的圆周与其直径的比）的近似值'),
    des: `
    <bb>${_l(`PI( )`)}</bb></br>
    <b>${_l(`示例：=PI( ) 返回近似值 3.141592653589793。`)}</b></br>`,
  },
  RADIANS: {
    name: _l('度数转弧度函数'),
    type: 'math',
    title: _l('将角度的度数转换为弧度'),
    des: `
      <bb>${_l(`RADIANS(度)`)}</bb></br>
      <b>${_l(`示例：=RADIANS(90) 将返回 1.5707963267949（90 度约为 1.5708 弧度）。`)}</b></br>`,
  },

  DEGREES: {
    name: _l('弧度转度数函数'),
    type: 'math',
    title: _l('将角度的弧度转换为度数'),
    des: `
      <bb>${_l(`DEGREES(弧度)`)}</bb></br>
      <b>${_l(`示例：=DEGREES(PI()) 将返回 180（π 弧度 = 180 度）。`)}</b></br>`,
  },

  SIN: {
    name: _l('正弦函数'),
    type: 'math',
    title: _l('返回以弧度表示的角度的正弦值'),
    des: `
      <bb>${_l(`SIN(弧度)`)}</bb></br>
      <b>${_l(`示例：=SIN(1) 将返回 0.841470984807897，即 1 弧度（约为 57.3 度）的正弦值。`)}</b></br>`,
  },

  COS: {
    name: _l('余弦函数'),
    type: 'math',
    title: _l('返回以弧度表示的角度的余弦值'),
    des: `
      <bb>${_l(`COS(弧度)`)}</bb></br>
      <b>${_l(`示例：=COS(1) 将返回 0.54030230586814，即弧度为 1（约为 57.3 度）的余弦值。`)}</b></br>`,
  },

  TAN: {
    name: _l('正切函数'),
    type: 'math',
    title: _l('返回以弧度表示的角度的正切值'),
    des: `
      <bb>${_l(`TAN(弧度)`)}</bb></br>
      <b>${_l(`示例：=TAN(1) 将返回 1.5574077246549，即 1 弧度（约为 57.3 度）的正切值。`)}</b></br>`,
  },

  COT: {
    name: _l('余切函数'),
    type: 'math',
    title: _l('返回以弧度表示的角度的余切值'),
    des: `
      <bb>${_l(`COT(弧度)`)}</bb></br>
      <b>${_l(`示例：=COT(RADIANS(45)) 将返回 1，即 45 度角的余切值。`)}</b></br>`,
  },

  ASIN: {
    name: _l('反正弦函数'),
    type: 'math',
    title: _l('返回数值的反正弦值'),
    des: `
      <bb>${_l(`ASIN(数值)`)}</bb></br>
      <b>${_l(
        `示例：=ASIN(0.84114709848079) 返回近似值 0.999400825621613，即正弦值为 0.8411470984807897 的角度的弧度（约为 57.3 度）。`,
      )}</b></br>`,
  },

  ACOS: {
    name: _l('反余弦函数'),
    type: 'math',
    title: _l('返回数值的反余弦值'),
    des: `
      <bb>${_l(`ACOS(数值)`)}</bb></br>
      <b>${_l(`示例：=ACOS(0.54030230586814) 将返回 1。`)}</b></br>`,
  },

  ATAN: {
    name: _l('反正切函数'),
    type: 'math',
    title: _l('返回数值的反正切值'),
    des: `
      <bb>${_l(`ATAN(数值)`)}</bb></br>
      <b>${_l(`示例：=ATAN(1) 将返回弧度为 0.785398163397448 的角度（45 度），其正切值为 1。`)}</b></br>`,
  },

  ACOT: {
    name: _l('反余切函数'),
    type: 'math',
    title: _l('返回数值的反余切值'),
    des: `
      <bb>${_l(`ACOT(数值)`)}</bb></br>
      <b>${_l(`示例：=ACOT(1) 将返回弧度为 0.785398163397448 的角度（45 度），其正切值为 1。`)}</b></br>`,
  },
  // string 文本函数
  REPLACE: {
    name: _l('替换指定位置的文本'),
    type: 'string',
    title: _l('使用指定字符替换指定位置上的内容'),
    des: `<bb>${_l(`REPLACE(原文本,开始位置,字符数,替换文本)`)}</bb></br>
        <li>${_l(`开始位置：1代表从第一个字符开始，且第一个字符也要被替换`)}</li>
        <li>${_l(`字符数：需要替换的字符数，字母、汉字、数字、空格都记为1个字符`)}</li>
        <b>${_l(`示例：=REPLACE(+8613534257715,1,3,'') ，结果：13534257715`)}</b><br />
        ${_l(`将带 +86 头的手机号码缩短为纯11位的数字（即将'+86'三个字符替换为空即可）`)}`,
  },
  REPT: {
    name: _l('生成重复字符'),
    type: 'string',
    title: _l('按照指定的次数重复显示文本'),
    des: `<b>${_l(`示例：=REPT('*',5) ，结果：*****`)}</b><br />
        ${_l(`重复生成5个星号`)}`,
  },
  MID: {
    name: _l('从中间提取'),
    type: 'string',
    title: _l('返回文本中从指定位置开始指定个数的字符'),
    des: `
      <bb>${_l(`MID(原文本,开始位置,字符数)`)}</bb><br />
      <li>${_l(`开始位置：1代表从第一个字符开始，且第一个字符也要被提取`)}</li>
      <li>${_l(`字符数：需要提取的字符数，字母、汉字、数字、空格都记为1个字符`)}</li>
      <b>${_l(`示例：=MID($编号字段$,5,4) ，结果：2021`)}</b><br />
      ${_l(`从规律为aaaa2021MMDDbbbb的编号中提取出年份`)}`,
  },
  RIGHT: {
    name: _l('从右提取'),
    type: 'string',
    title: _l('从文本最右侧起提取指定个数的字符'),
    des: `
        <bb>${_l(`RIGHT(原文本,[字符数])`)}</bb></br>
        <li>${_l(`字符数：需要提取的字符数，字母、汉字、数字、空格都记为1个字符`)}</li>
        <b>${_l(`示例：=RIGHT($编号字段$,4) ，结果：'bbbb'`)}</b><br />
        ${_l(`从规律为aaaa2021MMDDbbbb的编号中提取出bbbb`)}`,
  },
  LEFT: {
    name: _l('从左提取'),
    type: 'string',
    title: _l('从文本最左侧起提取指定个数的字符'),
    des: `
        <bb>${_l(`LEFT(原文本,[字符数])`)}</bb><br />
        <li>${_l(`字符数：需要提取的字符数，字母、汉字、数字、空格都记为1个字符`)}</li>
        <b>${_l(`示例：=LEFT($编号字段$,4) ，结果：'aaaa'`)}</b><br />
        ${_l(`从规律为aaaa2021MMDDbbbb的编号中提取出aaaa`)}`,
  },
  UPPER: {
    name: _l('转大写'),
    type: 'string',
    title: _l('将文本中的小写字母转换为大写字母'),
    des: `
        <bb>${_l(`UPPER(文本)`)}</bb><br />
        <b>${_l(`示例：=UPPER(' hello world! ') ，结果：' HELLO WORLD! '`)}</b><br />
        ${_l(`将' hello world! '转换成大写`)}`,
  },
  LOWER: {
    name: _l('转小写'),
    type: 'string',
    title: _l('将文本中的大写字母转换为小写字母'),
    des: `
      <bb>${_l(`LOWER(文本)`)}</bb></br>
      <b>${_l(`示例：=LOWER(' HELLO WORLD! ') ，结果：' hello world! '`)}</b><br />
      ${_l(`将' HELLO WORLD! '转换成小写`)}`,
  },
  CONCAT: {
    name: _l('合并文本'),
    type: 'string',
    title: _l('将两个或多个文本合并为一个整体'),
    des: `
        <bb>${_l(`CONCAT(文本1,文本2...)`)}</bb><br />
        <b>${_l(`示例：=CONCAT('aaaa','2021MMDD','bbbb') ，结果：aaaa2021MMDDbbbb`)}</b><br />
        ${_l(`合并aaaa、2021MMDD、bbbb三段文本`)}`,
  },
  STRING: {
    name: _l('强制转为文本'),
    type: 'string',
    title: _l('将数值等类型的值转为文本'),
    des: `
        <bb>${_l(`STRING(数值)`)}</bb><br />
        <b>${_l(`示例：=STRING(-1)+STRING(5)，结果：'-15'`)}</b><br />
        ${_l(`将-1、5两个数值拼接在一起`)}`,
  },
  TRIM: {
    name: _l('删除空格'),
    type: 'string',
    title: _l('删除文本首尾的空格'),
    des: `
        <bb>${_l(`TRIM(文本)`)}</bb><br />
        <b>${_l(`示例：=TRIM(' 南京 ')，结果：'南京'`)}</b><br />
        ${_l(`删除首尾空格`)}`,
  },
  CLEAN: {
    name: _l('删除文本中所有空格'),
    type: 'string',
    title: _l('删除文本中所有空格'),
    des: `
        <bb>${_l(`CLEAN(文本)`)}</bb><br />
        <b>${_l(`示例：=CLEAN('135 3425 7715')，结果："13534257715"`)}</b><br />
        ${_l(`删除手机号码字段中间的空格`)}`,
  },
  SUBSTITUTE: {
    name: _l('替换文本中的字符'),
    type: 'string',
    title: _l('在文本字符串中用新字符串替换原有字符串'),
    des: `
        <bb>${_l('SUBSTITUTE(原字符串主体, 被替换字符串, 新字符串, 替换位置)')}</bb><br />
        <ul>
            <li>${_l(`被替换字符串：原字符串主体中需要被替换的字符串`)}</li>
            <li>${_l(`新字符串：用作替换的字符串`)}</li>
            <li>${_l(`替换位置：指定要将第几个旧字符串替换为新字符串`)}</li>
        </ul>
        <b>${_l(`示例：=SUBSTITUTE("a b c d e f", "b", "B") 返回"a B c d e f"`)}</b><br />
        <b>${_l(`示例：=SUBSTITUTE("a a b b b c", "a", "A", 2) 返回"a A b b b c"`)}</b><br />
        <b>${_l(`示例：=SUBSTITUTE("a a b b b c", "b", "B") 返回"a a B B B c"`)}</b><br />
        <b>${_l(`示例：=SUBSTITUTE("aaabbccc", "bc", "BC", 2) 返回"aaabbccc"`)}</b><br />
    `,
  },
  // flow 逻辑函数
  IF: {
    name: _l('条件语句'),
    type: 'flow',
    title: _l('设置判断条件，然后根据判断结果true或false来返回不同的文本'),
    des: `
        <bb>${_l(`IF(表达式,成立时输出,不成立时输出)`)}</bb><br />
        <li>${_l(`无论表达式成立或不成立时，输出结果固定为文本类型`)}</li>
        <b>${_l(`示例：=IF($分数$>=60,'及格','不及格')，结果：'及格'`)}</b><br />
        ${_l(`如果分数大于等于60分，则记为及格，否则记为不及格`)}`,
  },
  OR: {
    name: _l('求或'),
    type: 'flow',
    title: _l(
      '判断多个条件中是否有任意一个条件成立，只要有一个参数为逻辑值true，OR函数就返回true。如果所有参数都为逻辑值false，OR函数才返回false',
    ),
    des: `
        <bb>${_l(`OR(表达式1,表达式2,...)`)}</bb><br />
        <b>${_l(`示例：=OR($语文分数$<=60,$英语分数$<=60,$数学分数$<=60) ，结果：true`)}</b><br />
        ${_l(`验证语数英三门课程是否有任何一门没有及格（实际只有两门及格）`)}`,
  },
  AND: {
    name: _l('求同'),
    type: 'flow',
    title: _l(
      '判断多个条件是否同时成立，如果所有参数都为逻辑值true，AND函数将返回true，只要其中一个参数为逻辑值false，AND函数就返回false',
    ),
    des: `
        <bb>${_l(`AND(表达式1,表达式2,...)`)}</bb><br />
        <b>${_l(`示例：=AND($语文分数$>=60,$英语分数$>=60,$数学分数$>=60) ，结果：false`)}</b><br />
        ${_l(`验证语数英三门课程是否都及格（实际只有两门及格）`)}`,
  },
  NOT: {
    name: _l('求反'),
    type: 'flow',
    title: _l('对逻辑值求反。如果逻辑值为false，NOT函数将返回true；如果逻辑值为true，NOT函数将返回false'),
    des: `
        <bb>${_l(`NOT(表达式)`)}</bb><br />
        <b>${_l(`示例：=NOT($分数$==60) ，结果：true`)}</b><br />
        ${_l(`对成绩是否刚好等于60分求反（实则刚好60分）`)}`,
  },
  FALSE: {
    name: _l('返回 false'),
    type: 'flow',
    title: _l('直接返回逻辑值 false'),
    des: `<bb>FALSE()</bb></br><b>${_l(`示例：=FALSE() ，结果：false`)}</b>`,
  },
  TRUE: {
    name: _l('返回true'),
    type: 'flow',
    title: _l('直接返回逻辑值true'),
    des: `<bb>TRUE()</bb></br><b>${_l(`示例：=TRUE() ，结果：true`)}</b>`,
  },
  ISBLANK: {
    name: _l('判断为空'),
    type: 'flow',
    title: _l('判断单元格是否为空，如果为空，返回true，否则返回false'),
    des: `
        <bb>${_l(`ISBLANK(文本)`)}</bb><br />
        <b>${_l(`示例：=ISBLANK($年龄$)，结果：true`)}</b><br />
        ${_l(`判断年龄字段是否为空`)}`,
  },
  IFS: {
    name: _l('条件判断函数'),
    type: 'flow',
    title: _l('根据多个条件返回相应的值'),
    des: `
        <bb>${_l('IFS(条件1, 值1, 条件2, 值2, ...)')}</bb><br />
        <ul>
            <li>${_l(`条件：一个或多个逻辑条件`)}</li>
            <li>${_l(`值：对应于每个条件的返回值`)}</li>
        </ul>
        <b>${_l(`示例：=IFS(A1 > 10, "大于10", A1 < 5, "小于5", true, "介于5和10之间")`)}</b><br />`,
  },
  // 高级函数
  ENCODEURI: {
    name: _l('URI 编码'),
    type: 'advanced',
    title: _l('将文本转换为URI编码，可以对包含中文字符的网址进行编码'),
    des: `
        ${_l('不转义')} , / ? : @ & = + $ # <br />
        <bb>${_l(`ENCODEURI(文本)`)}</bb><br />
        <b>${_l(`示例：=ENCODEURI('name=系统')，结果：'name=%E7%B3%BB%E7%BB%9F'`)}</b><br />
        ${_l(`对文本"name=系统"进行编码`)}`,
  },
  DECODEURI: {
    name: _l('URI 解码'),
    type: 'advanced',
    title: _l('将URI编码转换为文本，可以对包含中文字符的网址进行解码'),
    des: `
        <bb>${_l(`DECODEURI(文本)`)}</bb><br />
        <b>${_l(`示例：=DECODEURI('name=%E7%B3%BB%E7%BB%9F')，结果："name=系统"`)}</b><br />
        ${_l(`对文本"name=%E7%B3%BB%E7%BB%9F"进行解码`)}`,
  },
  ENCODEURICOMPONENT: {
    name: _l('URI 组件编码'),
    type: 'advanced',
    title: _l('将文本转换为URI编码，可以对包含中文字符的网址进行编码'),
    des: `
        ${_l('转义')} , / ? : @ & = + $ # <br />
        <bb>${_l(`ENCODEURICOMPONENT(文本)`)}</bb><br />
        <b>${_l(`示例：=ENCODEURICOMPONENT('name=系统')，结果：'name%3D%E7%B3%BB%E7%BB%9F'`)}</b><br />
        ${_l(`对文本"name=系统"进行编码`)}`,
  },
  DECODEURICOMPONENT: {
    name: _l('URI 组件解码'),
    type: 'advanced',
    title: _l('将URI编码转换为文本，可以对包含中文字符的网址进行解码'),
    des: `
        <bb>${_l(`DECODEURICOMPONENT(文本)`)}</bb><br />
        <b>${_l(`示例：=DECODEURICOMPONENT('name%3D%E7%B3%BB%E7%BB%9F')，结果："name=系统"`)}</b><br />
        ${_l(`对文本"name%3D%E7%B3%BB%E7%BB%9F"进行解码`)}`,
  },
  DISTANCE: {
    name: _l('计算两地间的距离'),
    type: 'advanced',
    title: _l('计算两地间的距离，结果单位为千米'),
    des: `
        <bb>${_l(`DISTANCE(定位字段1,定位字段2)`)}</bb><br />
        <li>${_l(`定位字段：如果需要设为静态值，格式为"经度,维度"`)}</li>
        <b>${_l(`示例：=DISTANCE("121.4224,31.1785",目的地定位)，结果：2.1358(km)`)}</b><br />
        ${_l(`计算上海市第六人民医院到漕河泾智汇园的距离`)}`,
  },
  FIND: {
    name: _l('查找单个文本'),
    type: 'string',
    title: _l('返回指定间隔符之间的文本内容（只返回从左到右查找到的第一个）'),
    des: `
        <bb>${_l(`FIND(原文本, 开始字符, 结束字符)`)}</bb><br />
        <li>${_l(`开始字符：如果是空，表示从第一个字符开始返回`)}</li>
        <li>${_l(`结束字符：如果是空，表示返回直至最后一个字符`)}</li>
        <b>${_l(`示例：=FIND("1天23小时15分钟","",天)，结果：1`)}</b><br />
        ${_l(`获取日期时间计算结果的"天"`)}`,
  },
  FINDA: {
    name: _l('查找多个文本'),
    type: 'string',
    title: _l('返回指定间隔符之间的文本内容，从左到右查找所有内容，并将结果打包成数组返回'),
    des: `
        <bb>${_l(`FINDA(原文本, 开始字符, 结束字符)`)}</bb><br />
        <li>${_l(`开始字符：如果是空，将无法得到结果`)}</li>
        <li>${_l(`结束字符：如果是空，将无法得到结果`)}</li>
        <b>${_l(`示例：=FINDA("(X2022)2f8f0af(NZP001)","(",")")，结果：X2022,NZP001`)}</b><br />
        ${_l(`获取条码中两组括号间的内容，并写入另一个文本字段中`)}`,
  },
  SPLIT: {
    name: _l('分割文本'),
    type: 'string',
    title: _l('按照指定的间隔符分割文本，将分割结果打包成数组返回'),
    des: `
        <bb>${_l(`SPLIT(原文本,间隔符)`)}</bb><br />
        <li>${_l(`间隔符：如果为空，将分割每一个字符`)}</li>
        <b>${_l(`示例：=SPLIT("HX045-SZ190-NZ021-LS097","-")，结果：'HX045,SZ190,NZ021,LS097'`)}</b><br />
        ${_l(`以"-"分割1组带4个物料ID的文本，并写入另一个文本字段中`)}`,
  },
  JOIN: {
    name: _l('合并文本'),
    type: 'string',
    title: _l('按照指定的间隔符把数组元素拼接成文本'),
    des: `
        <bb>${_l(`JOIN(数组,间隔符)`)}</bb><br />
        <b>${_l(`示例：=JOIN(部门字段,"-")，结果："产品部-销售部-研发部"`)}</b><br />
        ${_l(`把部门字段里的多个部门拼接成一个字符串整体`)}`,
  },
  INCLUDE: {
    name: _l('是否包含'),
    type: 'flow',
    title: _l('判断一个文本中是否包含指定的字符内容'),
    des: `
        <bb>${_l(`INCLUDE(原文本,检索的字符)`)}</bb><br />
        <b>${_l(`示例：=INCLUDE("上海市闵行区钦州北路",'闵行')，结果：true`)}</b><br />
        ${_l(`判断文本里是否包含"闵行"`)}`,
  },
  GETPOSITION: {
    name: _l('返回定位相关信息'),
    type: 'advanced',
    title: _l('从某个定位字段返回位置标题、详细地址或经纬度'),
    des: `
        <bb>${_l(`GETPOSITION(定位字段,需要的信息)`)}</bb><br />
        <li>${_l(`需要的信息：'title'-位置标题；'address'-详细地址；'x'-经度；'y'-纬度；'x,y'-经纬度`)}</li>
        <b>${_l(
          `示例：=GETPOSITION(打卡地点,'address')，结果：'上海市徐汇区漕河泾新兴技术开发区上海漕河泾开发区智汇园'`,
        )}</b><br />
        ${_l(`返回打卡地点的详细地址`)}`,
  },
  COUNTCHAR: {
    name: _l('计字符数'),
    type: 'math',
    title: _l('计算文本字段的字符数量'),
    des: `
        <bb>${_l(`COUNTCHAR(文本)`)}</bb><br />
        <b>${_l(`示例：=COUNTCHAR(标题)，结果：12`)}</b><br />
        ${_l(`计算标题"通过函数计算赋字段默认值"的字数`)}`,
  },
  WORKDAY: {
    name: _l('工作日计算函数'),
    type: 'date',
    title: _l('返回在某日期之前或之后、与该日期相隔指定工作日的某一日期的日期值'),
    des: `<bb>${_l(`WORKDAY(开始日期,天数,[假期列表])`)}</bb></br>
        <li>${_l(`开始日期：一个有效的日期格式`)}</li>
        <li>${_l(`天数：一个正数表示向后推算天数，一个负数表示向前推算天数`)}</li>
        <li>${_l(`假期列表：一个可选的日期列表，表示哪些天是假期`)}</li>
        <b>${_l(`示例：=WORKDAY('2025-02-19',10,['2025-02-23','2025-02-28'])，结果：2025-03-06`)}</b></br>
        ${_l(`计算从2025年2月19日开始，经过10个工作日后的日期，排除周末和指定的两个假期日期`)}`,
  },
  WORKDAY_INTL: {
    name: _l('自定义工作日计算'),
    type: 'date',
    title: _l('计算从某个日期开始，经过指定的工作日天数后的日期，支持自定义周末和可选的假期列表'),
    des: `<bb>${_l(`WORKDAY_INTL(开始日期,天数,[周末设置],[节假日期列表])`)}</bb></br>
        <li>${_l(`开始日期：一个有效的日期格式`)}</li>
        <li>${_l(`天数：一个正数表示向后推算天数，一个负数表示向前推算天数`)}</li>
        <li>${_l(
          `[周末设置]：指定周末的设置。可以是数字（1 到 17），表示一周中的哪些天是周末。默认值为 1，即周末为周六和周日`,
        )}</li>
        <li>${_l(`[节假日期列表]：一个包含假期日期的数组。这些日期会被排除在工作日之外`)}</li>
        <b>${_l(`示例：=WORKDAY_INTL('2025-02-19',10,1,['2025-02-23','2025-02-28']) ，结果：2025-03-06`)}</b></br>
        ${_l(`计算从2025年2月19日开始，经过10个工作日后的日期，排除周末和指定的两个假期日期`)}`,
  },

  WEEKNUM: {
    name: _l('周数计算函数'),
    type: 'date',
    title: _l('返回指定日期所在的年份中的第几周'),
    des: `<bb>${_l(`WEEKNUM(日期,[返回类型])`)}</bb></br>
        <li>${_l(`日期：日期格式的值`)}</li>
        <li>${_l(`[返回类型]：指定周数的计算方式。默认值为 1，表示一周从周日开始，周日为一周的第一天`)}</li>
        <b>${_l(`示例：=WEEKNUM('2025-02-19',2) ，结果：8`)}</b></br>
        ${_l(`返回2025年2月19日是该年的第8周（从周一计算）`)}`,
  },

  STRREVERSE: {
    name: _l('字符串反转函数'),
    type: 'string',
    title: _l('反转指定字符串的字符顺序'),
    des: `<bb>${_l(`STRREVERSE(文本)`)}</bb></br>
        <b>${_l(`示例：=STRREVERSE('Hello World') ，结果：dlroW olleH`)}</b></br>
        ${_l(`将文本"Hello World"的字符顺序反转`)}`,
  },

  NORM_S_DIST: {
    name: _l('标准正态分布累积函数'),
    type: 'math',
    title: _l('返回标准正态分布（即，其平均值为零，标准偏差为1）'),
    des: `<bb>${_l(`NORM_S_DIST(z,[累积])`)}</bb></br>
        <li>${_l(`z：表示需要计算其分布的数值`)}</li>
        <li>${_l(
          `累积：逻辑值，决定函数返回的形式。如果为true，返回累积分布函数；如果为false，返回概率密度函数。默认为true`,
        )}</li>
        <b>${_l(`示例：=NORM_S_DIST(1.96, true) ，结果：0.975`)}</b></br>
        ${_l(`计算标准正态分布中，Z值小于等于1.96的累积概率为97.5%`)}`,
  },

  PERMUT: {
    name: _l('排列组合函数'),
    type: 'math',
    title: _l('计算从一组对象中选择特定数量对象时的排列数'),
    des: `<bb>${_l(`PERMUT(总对象数,选择对象数)`)}</bb></br>
        <li>${_l(`总对象数：表示总对象数，必须是非负整数`)}</li>
        <li>${_l(`选择对象数：表示每次排列中选择的对象数，也必须是非负整数`)}</li>
        <b>${_l(`示例：=PERMUT(5,3) ，结果：60`)}</b></br>
        ${_l(`计算从5本书中选择3本进行排列时，有60种不同的排列方式`)}`,
  },

  COMBIN: {
    name: _l('组合数计算函数'),
    type: 'math',
    title: _l('计算从一组对象中选择特定数量对象时的组合数'),
    des: `<bb>${_l(`COMBIN(总对象数,选择对象数)`)}</bb></br>
        <li>${_l(`总对象数：表示总对象数，必须是非负整数`)}</li>
        <li>${_l(`选择对象数：表示每次组合中选择的对象数，也必须是非负整数`)}</li>
        <b>${_l(`示例：=COMBIN(5,3) ，结果：10`)}</b></br>
        ${_l(`计算从5本书中选择3本进行组合时，有10种不同的组合方式`)}`,
  },
};

export const functionDetails = _.pick(
  functionDetailsMap,
  _.uniq(
    [
      // 对方法进行排序
      /** 数学 */
      'SUM',
      'AVERAGE',
      'MIN',
      'MAX',
      'PRODUCT',
      'COUNTA',
      'ABS',
      'INT',
      'MOD',
      'ROUND',
      'ROUNDUP',
      'ROUNDDOWN',
      'CEILING',
      'FLOOR',
      'POWER',
      'LOG',
      'COUNTIF',
      'SUMIF',
      'COUNTBLANK',
      'COUNTARRAY',
      'SCORE',
      'COUNTCHAR',
      'RANDBETWEEN',
      'NUMBER',
      /** 文本 */
      'CONCAT',
      'REPLACE',
      'MID',
      'LEFT',
      'RIGHT',
      'TRIM',
      'CLEAN',
      'CLEAN',
      'REPT',
      'LOWER',
      'UPPER',
      'FIND',
      'FINDA',
      'SPLIT',
      'JOIN',
      'STRING',
      /** 逻辑 */
      'IF',
      'OR',
      'AND',
      'NOT',
      'ISBLANK',
      'INCLUDE',
      'FALSE',
      'TRUE',
      /** 高级 */
      'ENCODEURI',
      'ENCODEURICOMPONENT',
      'DECODEURI',
      'DECODEURICOMPONENT',
      'DISTANCE',
      'GETPOSITION',
    ].concat(Object.keys(functionDetailsMap)),
  ),
);

export interface FormulaFunctionDescription {
  name: string;
  type: string;
  title: string;
  des: string;
}
function isFunctionDescription(value: unknown): value is FormulaFunctionDescription {
  return (
    value !== null &&
    typeof value === 'object' &&
    ['name', 'type', 'title', 'des'].every(key => typeof Reflect.get(value, key) === 'string')
  );
}
export function getFunctionDescription(name: unknown): FormulaFunctionDescription | undefined {
  if (typeof name !== 'string' || !Object.hasOwn(functionDetails, name)) return undefined;
  const description: unknown = Reflect.get(functionDetails, name);
  return isFunctionDescription(description) ? description : undefined;
}
