export function createMatchSessionItem(key: string) {
  function read(): string | undefined {
    try {
      return sessionStorage.getItem(key) ?? undefined;
    } catch {
      return undefined;
    }
  }

  function write(value?: string): void {
    try {
      if (value === undefined) {
        sessionStorage.removeItem(key);
      } else {
        sessionStorage.setItem(key, value);
      }
    } catch {
      return;
    }
  }

  return { read, write };
}
