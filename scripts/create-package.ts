import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { execSync } from "node:child_process";
import * as readline from "node:readline";
import type { AppDeployment, DeployConfig, EmbarkConfig } from "./embark-config";

const ROOT = join(import.meta.dirname, "..");
const PACKAGES_DIR = join(ROOT, "packages");

function validateCamelCase(name: string): boolean {
  // Accepts camelCase and kebab-case, then converts to camelCase if needed
  return /^[a-z][a-zA-Z0-9]*(-[a-zA-Z0-9]+)*$/.test(name);
}

function validateSubdomain(subdomain: string): boolean {
  // Subdomain: lowercase letters, numbers, hyphens; 1-63 chars; no leading/trailing hyphens
  return /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/.test(subdomain);
}

function convertToCamelCase(name: string): string {
  return name
    .split("-")
    .map((part, idx) =>
      idx === 0 ? part : part.charAt(0).toUpperCase() + part.slice(1),
    )
    .join("");
}

async function getInput(question: string): Promise<string> {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

async function getRequiredInput(question: string, fieldName: string): Promise<string> {
  let value = "";
  while (!value) {
    value = await getInput(question);
    if (!value) {
      console.log(`❌ ${fieldName} is required\n`);
    }
  }
  return value;
}

function buildNetlifyToml(publishDir: string): string {
  return `[build]
  publish = "${publishDir}"
`;
}

async function createPackage() {
  console.log("📦 Package Creator - embark\n");

  // Ask for project name
  let projectName = "";
  while (!projectName || !validateCamelCase(projectName)) {
    projectName = await getInput("📝 Name (camelCase or kebab-case): ");

    if (!projectName || !validateCamelCase(projectName)) {
      console.log(
        "❌ Invalid name. Use only letters, numbers, and hyphens (e.g. my-package)\n",
      );
    }
  }

  const camelCaseName = convertToCamelCase(projectName);

  // Ask for title
  const title = await getRequiredInput("\n🏷️  Title (human-readable, e.g. 'My Awesome App'): ", "Title");

  // Ask for subdomain
  let subdomain = "";
  while (!subdomain || !validateSubdomain(subdomain)) {
    subdomain = await getInput(`\n🌐 Subdomain (e.g. 'my-app' → my-app.embark.dev) [default: ${camelCaseName.toLowerCase()}]: `);

    if (!subdomain) {
      subdomain = camelCaseName.toLowerCase();
    }

    if (!validateSubdomain(subdomain)) {
      console.log(
        "❌ Invalid subdomain. Use lowercase letters, numbers, and hyphens only.\n",
      );
      subdomain = "";
    }
  }

  // Ask for description
  const description = await getRequiredInput("\n📄 Description: ", "Description");

  // Ask for deploy target
  const deployAnswer = await getInput(
    "\n🚀 Deploy target:\n  1. GCP - Google Cloud Run (generates workflow + Dockerfile)\n  2. Netlify (generates workflow)\n  3. Other (custom deploy — you must create the workflow manually)\n  Choose [1/2/3]: ",
  );

  let appDeployment: AppDeployment = "gcp";
  if (deployAnswer === "2") {
    appDeployment = "netlify";
  } else if (deployAnswer === "3") {
    appDeployment = "other";
  }

  // Ask for workflowGen (boolean)
  const workflowAnswer = await getInput(
    appDeployment === "other"
      ? "\n🔄 Auto-generate a generic CI/CD workflow (you add the deploy steps)? [Y/n]: "
      : "\n🔄 Auto-generate GitHub Actions workflow? [Y/n]: ",
  );
  const workflowGen = workflowAnswer.toLowerCase() !== "n";

  // Ask for cloudflareUse only for gcp/netlify
  let cloudflareUse = false;
  if (appDeployment !== "other") {
    const cloudflareAnswer = await getInput(
      "\n☁️  Use Cloudflare for custom domain/DNS setup? [Y/n]: ",
    );
    cloudflareUse = cloudflareAnswer.toLowerCase() !== "n";
  }

  const packageDir = join(PACKAGES_DIR, camelCaseName);
  const srcDir = join(packageDir, "src");

  console.log(`\n🚀 Creating package: ${camelCaseName}`);
  console.log(`   Title: ${title}`);
  console.log(`   Subdomain: ${subdomain}`);
  console.log(`   Deploy: ${appDeployment}`);
  console.log(`   Workflow: ${workflowGen ? "auto-generate" : "manual"}`);
  console.log(`   Cloudflare: ${cloudflareUse ? "yes" : "no"}`);

  try {
    await mkdir(packageDir, { recursive: true });
    await mkdir(srcDir, { recursive: true });
    console.log(`  ✓ Created directory: packages/${camelCaseName}`);

    await createBaseFiles(camelCaseName, packageDir, srcDir, title, subdomain, description);

    if (appDeployment === "netlify") {
      const netlifyToml = buildNetlifyToml("dist");
      await writeFile(join(packageDir, "netlify.toml"), netlifyToml);
      console.log(`  ✓ Created: netlify.toml`);
    }

    const deployConfig: DeployConfig = {
      appDeployment,
      cloudflareUse,
      workflowGen,
    };

    await writeEmbarkConfig(packageDir, { deploy: deployConfig, name: camelCaseName, title, subdomain, description });

    try {
      execSync(`git add packages/${camelCaseName}/`, { cwd: ROOT, stdio: "inherit" });
    } catch {
      console.log(`  ⚠ Warning: Could not add to git automatically`);
    }

    console.log(`\n✅ Package created successfully!\n`);
    console.log(`Next steps:`);
    console.log(`  1. Edit packages/${camelCaseName}/src/index.ts`);
    console.log(`  2. Run: bun install`);
    if (workflowGen) {
      if (appDeployment === "other") {
        console.log(`  3. Commit your changes (generic workflow will be generated — add your deploy steps to it)`);
      } else {
        console.log(`  3. Commit your changes (workflow will be generated automatically)`);
      }
    } else {
      console.log(`  3. Commit your changes (no workflow will be auto-generated)`);
    }
    console.log();
  } catch (error) {
    console.error(`\n❌ Error creating package:`, error);
    process.exit(1);
  }
}

async function createBaseFiles(
  camelCaseName: string,
  packageDir: string,
  srcDir: string,
  title: string,
  subdomain: string,
  description: string,
): Promise<void> {
  const tsconfig = {
    extends: "../../tsconfig.json",
    compilerOptions: {
      composite: true,
      outDir: "./dist",
    },
    include: ["src/**/*"],
  };

  await writeFile(join(packageDir, "tsconfig.json"), JSON.stringify(tsconfig, null, 2) + "\n");
  console.log(`  ✓ Created: tsconfig.json`);

  const packageJson = {
    name: `@embark/${camelCaseName}`,
    description,
    version: "0.0.1",
    private: true,
    type: "module",
  };

  await writeFile(
    join(packageDir, "package.json"),
    JSON.stringify(packageJson, null, 2) + "\n",
  );
  console.log(`  ✓ Created: package.json`);

  const indexTs = `// ${camelCaseName}\n\nexport function hello(): string {\n  return "Hello from ${camelCaseName}";\n}\n`;
  await writeFile(join(srcDir, "index.ts"), indexTs);
  console.log(`  ✓ Created: src/index.ts`);
}

async function writeEmbarkConfig(
  packageDir: string,
  config: EmbarkConfig,
): Promise<void> {
  const configContent = `// This file is auto-generated by Embark. Do not remove.
// Edit these fields to update your package configuration.
${JSON.stringify(config, null, 2)}
`;
  await writeFile(join(packageDir, ".embark.jsonc"), configContent);
  console.log(`  ✓ Created: .embark.jsonc`);
}

if (import.meta.main) {
  createPackage().catch((error) => {
    console.error("[create-package] error:", error);
    process.exit(1);
  });
}
