// Test-only: lets component tests import "*.module.css". Each class name maps
// to itself, so rendered HTML still contains recognisable class names.
require.extensions[".css"] = (module) => {
  const map = new Proxy(
    {},
    { get: (_t, key) => (typeof key === "string" && key !== "__esModule" && key !== "then" ? key : undefined) }
  );
  module.exports = map;
};
