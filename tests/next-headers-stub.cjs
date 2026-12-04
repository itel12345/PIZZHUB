/* eslint-disable @typescript-eslint/no-require-imports */
// Test-only. `cookies()` from next/headers only works inside a real Next
// request. Admin handlers call it, so tests can set globalThis.__TEST_COOKIES
// (name -> value) to act as a given session. Everything else in next/headers
// is left untouched.
const Module = require("node:module");
const originalLoad = Module._load;
Module._load = function (request, ...rest) {
  const mod = originalLoad.call(this, request, ...rest);
  if (request === "next/headers") {
    return {
      ...mod,
      cookies: async () => ({
        get: (name) => {
          const value = globalThis.__TEST_COOKIES?.[name];
          return value === undefined ? undefined : { name, value };
        },
      }),
    };
  }
  return mod;
};
