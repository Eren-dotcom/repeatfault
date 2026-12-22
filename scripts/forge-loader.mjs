// Redirects @forge/* imports to local stubs so the unmodified deployed
// handlers in src/index.js can run (and be tested) outside Atlassian.
// Usage: import { register } from 'node:module';
//        register('./forge-loader.mjs', import.meta.url);  // before importing src/index.js
const STUBS = {
  '@forge/resolver': './forge-stubs/resolver.mjs',
  '@forge/api': './forge-stubs/api.mjs',
  '@forge/kvs': './forge-stubs/kvs.mjs',
};
export async function resolve(specifier, context, next) {
  if (STUBS[specifier]) {
    return { url: new URL(STUBS[specifier], import.meta.url).href, shortCircuit: true };
  }
  return next(specifier, context);
}
