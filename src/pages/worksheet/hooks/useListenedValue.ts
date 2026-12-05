import { useCallback, useEffect, useState } from 'react';
import { emitter } from 'src/utils/common';

export default function useListenedValue(key: string) {
  const [value, setValue] = useState<unknown>();
  const handleCacheUpdate = useCallback((newValue: unknown) => {
    setValue(newValue);
  }, []);
  useEffect(() => {
    emitter.addListener(key, handleCacheUpdate);
    return () => {
      emitter.removeListener(key, handleCacheUpdate);
    };
  }, []);
  return value;
}
