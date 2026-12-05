// 本文件自己导出一个叫 configureStore 的函数，所以给 RTK 的同名导出起个别名。
import { configureStore as createReduxStore } from '@reduxjs/toolkit';
import { makeRootReducer } from './reducers';

// Immutable.js collections can update their cached hash on reads.
const IGNORED_PATHS = ['kc.list', 'kc.selectedItems'];

export function configureStore() {
  return createReduxStore({
    reducer: makeRootReducer(),
    devTools: process.env['NODE_ENV'] !== 'production',
    middleware: getDefaultMiddleware =>
      getDefaultMiddleware({
        serializableCheck: { ignoredPaths: IGNORED_PATHS },
        immutableCheck: { ignoredPaths: IGNORED_PATHS },
      }),
  });
}

const store = configureStore();

// react-redux 9 把裸 useDispatch() 收紧成 Dispatch<UnknownAction>，不认 thunk。
// RTK 从 store 推导出的 dispatch 类型是带 thunk 中间件的，所以要 dispatch thunk 的
// 组件应当写 useDispatch<AppDispatch>()。
export type AppDispatch = typeof store.dispatch;
export type RootState = ReturnType<typeof store.getState>;

export default store;
