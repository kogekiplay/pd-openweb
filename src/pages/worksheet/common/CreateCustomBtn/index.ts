import retryableComponent from 'src/utils/retryableComponent';

export default retryableComponent(() => import('./CreateCustomBtn'), {
  dismiss: props => props.onClose?.(),
});
