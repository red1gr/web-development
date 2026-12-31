import js from "@eslint/js";
import globals from "globals";

export default [
  { ignores: ["node_modules/", "test-results/", "playwright-report/"] },
  js.configs.recommended,
  {
    files: ["**/*.js"],
    languageOptions: { globals: globals.node },
  },
  {
    files: ["site/**/*.js", "template/**/*.js", "e2e/**/*.js"],
    languageOptions: { globals: globals.browser },
  },
  {
    files: ["src/lib/**/*.js"],
    languageOptions: { globals: { ...globals.browser } },
  },
];
