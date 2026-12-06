import { useSelector } from 'react-redux';
import _ from 'lodash';
import type { RootState } from 'src/redux/types';
import retryableComponent from 'src/utils/retryableComponent';

const ActiveLinkageBtn = retryableComponent(() => import('./ActiveLinkageBtn'));

export default function LinkageBtn() {
  const linkageFiltersGroup = useSelector((state: RootState) => state.mobile.linkageFiltersGroup);
  return _.isEmpty(linkageFiltersGroup) ? null : <ActiveLinkageBtn linkageFiltersGroup={linkageFiltersGroup} />;
}
