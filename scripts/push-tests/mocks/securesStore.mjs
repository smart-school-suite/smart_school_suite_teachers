export const s = { m: new Map() };
export const secureStorage = {
  getItem: async (k) => s.m.get(k) ?? null,
  setItem: async (k, v) => { s.m.set(k, String(v)); return true; },
  removeItem: async (k) => { s.m.delete(k); },
};
