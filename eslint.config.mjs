import { readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";

import prettier from "eslint-config-prettier/flat";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import { defineConfig, globalIgnores } from "eslint/config";
import tseslint from "typescript-eslint";

const FEATURES_DIR = fileURLToPath(new URL("./src/features", import.meta.url));

function listFeatures() {
  try {
    return readdirSync(FEATURES_DIR, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name);
  } catch {
    return [];
  }
}

/**
 * Feature boundaries (see AGENTS.md):
 * - shared code (components, hooks, lib, config, testing) never imports features or routes;
 * - features never import routes;
 * - a feature may import another feature's `api` folder only.
 */
function boundaryZones() {
  const features = listFeatures();
  const crossFeatureZones = features.map((feature) => ({
    target: `./src/features/${feature}`,
    from: "./src/features",
    except: [
      `./${feature}`,
      ...features.filter((other) => other !== feature).map((other) => `./${other}/api`),
    ],
    message:
      "Features may only import another feature's `api` folder. Move shared code to src/lib or src/components.",
  }));

  return [
    ...crossFeatureZones,
    {
      target: "./src/features",
      from: "./src/app",
      message: "Features must not depend on routes.",
    },
    {
      target: ["./src/components", "./src/hooks", "./src/lib", "./src/config"],
      from: ["./src/features", "./src/app"],
      message: "Shared code must not depend on features or routes.",
    },
  ];
}

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["**/*.{ts,tsx}"],
    extends: [tseslint.configs.strictTypeChecked],
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_", ignoreRestSiblings: true },
      ],
      "@typescript-eslint/no-unused-expressions": "error",
      "@typescript-eslint/restrict-template-expressions": ["error", { allowNumber: true }],
      "@typescript-eslint/no-misused-promises": [
        "error",
        { checksVoidReturn: { attributes: false } },
      ],
      "@typescript-eslint/switch-exhaustiveness-check": "error",
      "@typescript-eslint/consistent-type-imports": ["error", { fixStyle: "inline-type-imports" }],
      curly: ["error", "all"],
      eqeqeq: ["error", "always"],
      "no-console": ["error", { allow: ["warn", "error"] }],
      "react/no-danger": "error",
      "import/no-restricted-paths": ["error", { zones: boundaryZones() }],
      // Import cycles are checked by scripts/check-import-cycles.mjs (npm run lint), which is much
      // faster than import/no-cycle.
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["../../*"],
              message: "Use the @/ alias instead of deep relative imports.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["**/*.test.{ts,tsx}", "src/testing/**"],
    rules: {
      "@typescript-eslint/no-non-null-assertion": "off",
      "@typescript-eslint/unbound-method": "off",
    },
  },
  {
    // Generated shadcn/ui primitives: keep them close to upstream so they can be re-added.
    files: ["src/components/ui/**"],
    extends: [tseslint.configs.disableTypeChecked],
    rules: {
      "@typescript-eslint/consistent-type-imports": "off",
      "@typescript-eslint/no-unnecessary-condition": "off",
      "react/no-danger": "off",
      curly: "off",
      eqeqeq: "off",
    },
  },
  {
    files: ["**/*.{js,mjs,cjs}"],
    extends: [tseslint.configs.disableTypeChecked],
  },
  prettier,
  globalIgnores([".next/**", "out/**", "build/**", "coverage/**", "next-env.d.ts"]),
]);

export default eslintConfig;
