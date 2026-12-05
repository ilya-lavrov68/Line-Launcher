// Check actual frontend entrypoints, not just the node_modules directory.
// CSS and asset imports must resolve even in incomplete/production-only installs.
import { existsSync } from "node:fs";
import path from "node:path";

export function missingFrontendDependencies(root) {
  // These two packages are ESM-only: `require.resolve` fails because their
  // exports expose an `import` condition, even when Vite can import them. Check
  // their published ESM targets directly so the doctor agrees with the build.
  const modules = [
    "node_modules/vite/package.json",
    "node_modules/@vitejs/plugin-react/package.json",
    "node_modules/@tailwindcss/vite/package.json",
    "node_modules/tailwindcss/index.css",
    "node_modules/typescript/package.json",
    "node_modules/@solar-icons/react/dist/icons/bold/server.mjs",
    "node_modules/@mingcute/react/dist/styles/core-filled/telegram.js",
  ];
  const missing = modules
    .filter((relativePath) => !existsSync(path.join(root, relativePath)))
    .map((relativePath) => {
      if (relativePath.includes("@solar-icons/react"))
        return "@solar-icons/react/bold/server";
      if (relativePath.includes("@mingcute/react"))
        return "@mingcute/react/core-filled/telegram";
      return relativePath.replace(/^node_modules\//, "");
    });
  // The shadcn stylesheet is vendored, not resolved through node_modules.
  if (!existsSync(path.join(root, "src/vendor/shadcn/tailwind.css")))
    missing.push("src/vendor/shadcn/tailwind.css");
  // This package exposes only a CSS `style` condition, not a Node entrypoint.
  if (
    !existsSync(
      path.join(root, "node_modules/tw-animate-css/dist/tw-animate.css"),
    )
  )
    missing.push("tw-animate-css");
  return missing;
}

export const frontendDependenciesHelp =
  "Из корня проекта выполните: npm ci --include=dev. Если ошибка повторится, проверьте npm config get omit и NODE_ENV.";
