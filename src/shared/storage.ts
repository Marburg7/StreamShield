/**
 * StreamShield — Chrome Storage Wrapper with In-Memory Test Fallback
 */

const memoryFallback = new Map<string, unknown>();

function cloneSafe<T>(value: T): T {
  if (value === null || typeof value !== 'object') return value;
  try {
    return JSON.parse(JSON.stringify(value)) as T;
  } catch {
    return value;
  }
}

function hasChromeLocalStorage(): boolean {
  return (
    typeof chrome !== 'undefined' &&
    Boolean(chrome?.storage?.local) &&
    typeof chrome.storage.local.get === 'function'
  );
}

export async function storageGet<T>(key: string, defaultValue: T): Promise<T> {
  if (!hasChromeLocalStorage()) {
    return memoryFallback.has(key) ? cloneSafe(memoryFallback.get(key) as T) : defaultValue;
  }
  return new Promise((resolve) => {
    try {
      chrome.storage.local.get([key], (result) => {
        if (chrome.runtime?.lastError) {
          resolve(defaultValue);
          return;
        }
        if (result && Object.prototype.hasOwnProperty.call(result, key) && result[key] !== undefined) {
          resolve(result[key] as T);
        } else {
          resolve(defaultValue);
        }
      });
    } catch {
      resolve(defaultValue);
    }
  });
}

export async function storageSet<T>(key: string, value: T): Promise<boolean> {
  if (!hasChromeLocalStorage()) {
    memoryFallback.set(key, cloneSafe(value));
    return true;
  }
  return new Promise((resolve) => {
    try {
      chrome.storage.local.set({ [key]: value }, () => {
        if (chrome.runtime?.lastError) {
          resolve(false);
          return;
        }
        resolve(true);
      });
    } catch {
      resolve(false);
    }
  });
}

export function onStorageChange<T>(
  key: string,
  callback: (newValue: T | undefined, oldValue: T | undefined) => void
): () => void {
  if (typeof chrome === 'undefined' || !chrome?.storage?.onChanged) {
    return () => {};
  }
  const listener = (changes: Record<string, chrome.storage.StorageChange>, areaName: string) => {
    if (areaName !== 'local') return;
    if (changes && Object.prototype.hasOwnProperty.call(changes, key)) {
      callback(changes[key].newValue as T | undefined, changes[key].oldValue as T | undefined);
    }
  };
  chrome.storage.onChanged.addListener(listener);
  return () => {
    try {
      chrome.storage.onChanged.removeListener(listener);
    } catch {
      // Extension context may be invalidated
    }
  };
}

export function clearMemoryStorage(): void {
  memoryFallback.clear();
}
