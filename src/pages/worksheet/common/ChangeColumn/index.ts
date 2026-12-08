import retryableComponent from 'src/utils/retryableComponent';

export default retryableComponent(() => import(/* webpackChunkName: "worksheet-column-visibility-panel" */ './ChangeColumn'));
