// Local in-memory stub for @forge/kvs.
const store = new Map();
export const kvs = {
  get: async key => store.get(key) ?? null,
  set: async (key, value) => { store.set(key, value); },
  delete: async key => { store.delete(key); },
};
