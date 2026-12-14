import { configureStore } from '@reduxjs/toolkit';
import rootReducer from './rootReducer';

export const createAppStore = (preloadedState) => configureStore({ reducer: rootReducer, preloadedState });

export const store = createAppStore();
export default store;
