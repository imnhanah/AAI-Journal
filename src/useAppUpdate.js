import { useSyncExternalStore } from 'react';
import { appUpdate } from './appUpdateHost.js';

export function useAppUpdate() {
  const state = useSyncExternalStore(appUpdate.subscribe, appUpdate.getState, appUpdate.getState);
  return { state, store: appUpdate };
}
