import { Provider } from 'react-redux';
import { Drawer } from 'antd';
import functionWrap from 'ming-ui/components/FunctionWrap';
import store from 'src/redux/configureStore';
import AuthAccess from './AuthAccess';
import OrganizationSection from './enterprise';
import type { PersonalDrawerTarget } from './personalDrawerTarget';

function PersonalDrawer({ target, onClose }: { target: PersonalDrawerTarget; onClose(): void }) {
  return (
    <Provider store={store}>
      <Drawer open size={900} onClose={onClose} title={target === 'enterprise' ? _l('我的组织') : _l('授权与访问')}>
        {target === 'enterprise' ? <OrganizationSection /> : <AuthAccess defaultTab={target} />}
      </Drawer>
    </Provider>
  );
}

export default function openPersonalDrawer(target: PersonalDrawerTarget) {
  return functionWrap(PersonalDrawer, { target, closeFnName: 'onClose' });
}
