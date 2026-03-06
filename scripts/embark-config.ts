import { access, readFile } from "node:fs/promises";
import { join } from "node:path";
import type { AppDeployment, DeployConfig, EmbarkConfig } from "../shared/types/deploy";
import { REQUIRED_EMBARK_FIELDS } from "../shared/types/deploy";

export type { AppDeployment, DeployConfig, EmbarkConfig };
export { REQUIRED_EMBARK_FIELDS };

function stripJsonComments(content: string): string {
  // Remove single-line comments (// ...)
  let result = content.replace(/\/\/.*$/gm, "");
  // Remove multi-line comments (/* ... */)
  result = result.replace(/\/\*[\s\S]*?\*\//g, "");
  return result;
}

export async function readEmbarkConfig(packageDir: string): Promise<Partial<EmbarkConfig> | null> {
  const configPath = join(packageDir, ".embark.jsonc");
  try {
    await access(configPath);
    const content = await readFile(configPath, "utf-8");
    const cleanedContent = stripJsonComments(content);
    const config = JSON.parse(cleanedContent) as Partial<EmbarkConfig>;
    return config;
  } catch {
    return null;
  }
}

export async function getAppDeployment(packageDir: string): Promise<AppDeployment> {
  const config = await readEmbarkConfig(packageDir);
  return config?.deploy?.appDeployment ?? "gcp";
}

export async function isNetlifyPackage(packageDir: string): Promise<boolean> {
  const target = await getAppDeployment(packageDir);
  return target === "netlify";
}

export async function isExternalDeploy(packageDir: string): Promise<boolean> {
  const target = await getAppDeployment(packageDir);
  return target === "other";
}

/**
 * Determines if a workflow should be generated for this package.
 * All targets (gcp, netlify, other) generate a workflow when workflowGen === true.
 * - gcp: uses workflow.gcp.template.yml
 * - netlify: uses workflow.netlify.template.yml
 * - other: uses workflow.template.yml (generic CI/CD starter)
 */
export async function shouldGenerateWorkflow(packageDir: string): Promise<boolean> {
  const config = await readEmbarkConfig(packageDir);
  if (!config?.deploy?.appDeployment) return false;
  return config?.deploy?.workflowGen === true;
}

export async function hasEmbarkConfig(packageDir: string): Promise<boolean> {
  const config = await readEmbarkConfig(packageDir);
  return config !== null;
}

/**
 * Returns the list of missing required fields in the config
 */
export function getMissingFields(config: Partial<EmbarkConfig> | null): (keyof EmbarkConfig)[] {
  if (!config) {
    return [...REQUIRED_EMBARK_FIELDS];
  }

  return REQUIRED_EMBARK_FIELDS.filter((field) => {
    const value = config[field];
    if (value === undefined || value === null || value === "") return true;
    // For deploy, check if it's a complete DeployConfig object
    if (field === "deploy") {
      const deploy = value as Partial<DeployConfig>;
      return (
        deploy.appDeployment === undefined ||
        deploy.cloudflareUse === undefined ||
        deploy.workflowGen === undefined
      );
    }
    return false;
  });
}

/**
 * Checks if the config has all required fields filled
 */
export function isConfigComplete(config: Partial<EmbarkConfig> | null): config is EmbarkConfig {
  return getMissingFields(config).length === 0;
}

/**
 * Checks if the package has a complete .embark.jsonc with all required fields
 */
export async function hasCompleteEmbarkConfig(packageDir: string): Promise<boolean> {
  const config = await readEmbarkConfig(packageDir);
  return isConfigComplete(config);
}
