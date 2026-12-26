import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import { defineConfig, globalIgnores } from 'eslint/config';
import tseslint from 'typescript-eslint';

/** @param {string} rootDir directory of the package that is linted */
export const baseConfig = (rootDir) =>
  defineConfig(
    globalIgnores(['dist/', 'src/generated/', '.next/', 'coverage/']),
    js.configs.recommended,
    {
      files: ['**/*.ts', '**/*.tsx'],
      extends: [tseslint.configs.strictTypeChecked],
      languageOptions: {
        parserOptions: { projectService: true, tsconfigRootDir: rootDir },
      },
    },
    prettier,
  );
