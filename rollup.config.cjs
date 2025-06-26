const resolve = require("@rollup/plugin-node-resolve").default;
const commonjs = require("@rollup/plugin-commonjs");
const typescript = require("@rollup/plugin-typescript");

module.exports = {
  input: "src/index.ts",
  output: {
    file: "dist/tablesmith.umd.js",
    format: "umd",
    name: "Tablesmith",
    sourcemap: true,
  },
  plugins: [
    resolve(),
    commonjs({ include: ["src/**"] }),
    typescript({ tsconfig: "./tsconfig.json", declaration: false }),
  ],
};
