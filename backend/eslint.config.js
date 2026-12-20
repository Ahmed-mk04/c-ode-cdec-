import prettier from "eslint-config-prettier";

export default [
  {
    files: ["**/*.js"],
    languageOptions: {
      sourceType: "module",
      ecmaVersion: 2024,
    },
    rules: {
      semi: ["error", "always"],
      quotes: ["error", "single"],
      "no-unused-vars": ["warn", { args: "none" }],
      eqeqeq: ["error", "always"],
      curly: ["error", "multi"],
    },
  },
  prettier,
];
