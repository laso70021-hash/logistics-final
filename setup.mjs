import {mkdirSync,copyFileSync,existsSync,writeFileSync} from 'node:fs'
import {dirname} from 'node:path'
const files={
  "app__website.css": "app/website.css",
  "app__dashboard__page.tsx": "app/dashboard/page.tsx",
  "app__forgot-password__page.tsx": "app/forgot-password/page.tsx",
  "app__help__page.tsx": "app/help/page.tsx",
  "app__login__page.tsx": "app/login/page.tsx",
  "app__pricing__page.tsx": "app/pricing/page.tsx",
  "app__product__page.tsx": "app/product/page.tsx",
  "app__signup__page.tsx": "app/signup/page.tsx",
  "public__darkIcon.webp": "public/darkIcon.webp",
  "public__lightIcon.webp": "public/lightIcon.webp",
  "public__darkLogo.webp": "public/darkLogo.webp",
  "public__lightLogo.webp": "public/lightLogo.webp",
  "public__harbor.webp": "public/harbor.webp",
  "tests__print.cjs": "tests/print.cjs",
  "drizzle__0006_documents.sql": "drizzle/0006_documents.sql",
  "tests__access.mjs": "tests/access.mjs",
  "drizzle__0007_login.sql": "drizzle/0007_login.sql",
  "app__api__store__auth.ts": "app/api/store/auth.ts",
  "drizzle__0005_account_profile.sql": "drizzle/0005_account_profile.sql",
  "drizzle__0004_bin_cards.sql": "drizzle/0004_bin_cards.sql",
  "app__api__store__route.ts": "app/api/store/route.ts",
  "app__globals.css": "app/globals.css",
  "app__layout.tsx": "app/layout.tsx",
  "app__page.tsx": "app/page.tsx",
  "app__plans.ts": "app/plans.ts",
  "drizzle__0000_storage.sql": "drizzle/0000_storage.sql",
  "drizzle__0001_business.sql": "drizzle/0001_business.sql",
  "drizzle__0002_operations.sql": "drizzle/0002_operations.sql",
  "drizzle__0003_rack_positions.sql": "drizzle/0003_rack_positions.sql",
  "public__favicon.svg": "public/favicon.svg",
  "public__floor.webp": "public/floor.webp",
  "scripts__build-verified.sh": "scripts/build-verified.sh",
  "scripts__execution-profile.mjs": "scripts/execution-profile.mjs",
  "scripts__install-ci.mjs": "scripts/install-ci.mjs",
  "scripts__install-ci.sh": "scripts/install-ci.sh",
  "scripts__install-pnpm.sh": "scripts/install-pnpm.sh",
  "scripts__npm-install.mjs": "scripts/npm-install.mjs",
  "scripts__pnpm-install.mjs": "scripts/pnpm-install.mjs",
  "scripts__run-framework.mjs": "scripts/run-framework.mjs",
  "scripts__sites-env.mjs": "scripts/sites-env.mjs",
  "scripts__sites-env.sh": "scripts/sites-env.sh",
  "scripts__tool-environment.mjs": "scripts/tool-environment.mjs",
  "scripts__vite__sites-vite-plugin.LICENSE": "scripts/vite/sites-vite-plugin.LICENSE",
  "scripts__vite__sites-vite-plugin.ts": "scripts/vite/sites-vite-plugin.ts",
  "tests__labels.cjs": "tests/labels.cjs",
  "tests__render.cjs": "tests/render.cjs",
  "tests__warehouse.mjs": "tests/warehouse.mjs",
  "worker__index.ts": "worker/index.ts"
}
for (const [source,target] of Object.entries(files)) {
  mkdirSync(dirname(target),{recursive:true})
  if(!existsSync(target))copyFileSync(source,target)
}
mkdirSync('.openai',{recursive:true})
if(!existsSync('.openai/hosting.json'))writeFileSync('.openai/hosting.json','{"project_id":"REPLACE_WITH_SITE_ID","d1":"DB","r2":"BUCKET"}')

