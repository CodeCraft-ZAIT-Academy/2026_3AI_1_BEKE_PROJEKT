/** Bezpečné čítanie a zápis do localStorage (napr. v súkromnom okne môže zlyhať). */
export function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}

export function saveToStorage<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ak sa uložiť nedá, aplikácia funguje ďalej len v pamäti.
  }
}
