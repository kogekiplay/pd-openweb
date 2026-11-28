import base, { controllerName } from './base';
import type { ApiArgs, ApiOptions } from './apiTypes';
/**
 * activity
*/
const activity = {
  getPartitionList: function(args: ApiArgs = {}, options: ApiOptions = {}) {
    return mdyAPI(controllerName, 'activitygetPartitionList', args, {
      ...options,
      ajaxOptions: { ...base.ajaxOptions, url: base.server(options) + '/activity/getPartitionList', type: 'GET' },
    });
  },
  /**
   * null
   * @param {Object} options 配置参数
   */
  remove_1: function(args: ApiArgs = {}, options: ApiOptions = {}) {
    base.ajaxOptions.url = base.server(options) + '/activity/remove';
    base.ajaxOptions.type = 'POST';
    return mdyAPI(controllerName, 'activityremove', args, $.extend({}, base, options));
  },
  /**
   * null
   * @param {string} [args.processId] *null
   * @param {integer} [args.pageIndex] null
   * @param {integer} [args.pageSize] null
   * @param {Object} options 配置参数
   */
  getList_2: function(args: ApiArgs = {}, options: ApiOptions = {}) {
    base.ajaxOptions.url = base.server(options) + '/activity/getList';
    base.ajaxOptions.type = 'GET';
    return mdyAPI(controllerName, 'activitygetList', args, $.extend({}, base, options));
  },
};
export default activity;
