/**
 * 链接转化,将字符串中的链接转化为成a 标签
 * @param {*} str
 */
export const toLink = (str: string): string => {
  // url前面加一个空格
  // str = str.replace(/(http|https|ftp):\/\//ig, ' $1://');
  const urlReg = /((http|https|ftp):\/\/|w{1,3}\.)[^\s|<|\u4E00-\u9FA5]+/gi;
  // var urlReg = /((http|https|ftp):\/\/|www)[^\s\|<\|\u4E00-\u9FA5]*[^(http|https|ftp:\/\/)]/ig;
  return str.replace(urlReg, m => {
    let _href = m;

    if (m.match(/^w{1,3}/)) {
      _href = 'http://' + m;
    }

    return '<a class="convertLink" target="_blank" href="' + _href + '">' + m.replace('&', '&amp;') + '</a>';
  });
};

/**
 * 标签转化
 * @param {*} msg
 */
export const tagConvert = (msg: string): string => {
  return msg.replace(/</g, '&lt').replace(/>/g, '&gt;');
};
