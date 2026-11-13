import { config } from "@aivo/eslint-config/base";

/**
 * @type {import("eslint").Linter.Config[]}
 */
export default [
  {
    // One-off inspection scripts that live next to the app they debug are not
    // part of the application source. They drive a browser from the command
    // line and therefore use the Node globals, which the application code
    // must not.
    //
    // The pattern is anchored to the root of the app so that the real
    // configuration files in the same directory are still linted.
    ignores: ["aivo-*.mjs"],
  },
  ...config,
];
