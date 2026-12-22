// Local stub for @forge/api. Tests may set globalThis.__jiraHandler(path, opts)
// to script Jira responses; default is a 404 so seed-only paths run.
export const route = (strings, ...values) =>
  strings.reduce((acc, s, i) => acc + s + (values[i] ?? ''), '');
const notFound = { ok: false, status: 404, json: async () => ({}) };
export default {
  asUser: () => ({
    requestJira: async (path, opts) =>
      globalThis.__jiraHandler ? globalThis.__jiraHandler(path, opts) : notFound,
  }),
};
