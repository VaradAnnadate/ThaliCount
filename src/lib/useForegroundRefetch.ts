import { useCallback, useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { useFocusEffect } from 'expo-router';

/**
 * Runs `callback` whenever the screen gains focus AND whenever the app returns to the foreground.
 */
export function useRefetchOnFocusAndForeground(callback: () => void | Promise<void>) {
  const callbackRef = useRef(callback);
  callbackRef.current = callback;

  useFocusEffect(
    useCallback(() => {
      void callbackRef.current();
    }, [])
  );

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        void callbackRef.current();
      }
    });
    return () => {
      subscription.remove();
    };
  }, []);
}
