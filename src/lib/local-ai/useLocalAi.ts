import { useEffect, useState } from 'react';
import { localAiManager, type LocalAiManagerState } from './localAiManager';

/**
 * React hook subscribing to `localAiManager` state and probing WebGPU + Cache Storage once on mount.
 * Zero HTTP requests.
 */
export function useLocalAi(): LocalAiManagerState {
  const [state, setState] = useState<LocalAiManagerState>(() => localAiManager.getState());

  useEffect(() => {
    const unsubscribe = localAiManager.subscribe(setState);
    if (!localAiManager.getState().capabilities) {
      void localAiManager.refreshEnvironment();
    }
    return unsubscribe;
  }, []);

  return state;
}

