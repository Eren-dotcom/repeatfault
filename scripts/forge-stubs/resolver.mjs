// Local stub for @forge/resolver: captures resolver definitions so tests and
// the MCP proof harness can invoke the exact handlers in src/index.js.
export default class Resolver {
  constructor() { globalThis.__repeatfaultDefs = {}; }
  define(key, fn) { globalThis.__repeatfaultDefs[key] = fn; }
  getDefinitions() { return globalThis.__repeatfaultDefs; }
}
