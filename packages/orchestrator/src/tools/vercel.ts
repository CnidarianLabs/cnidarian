/**
 * Vercel Deployment Tools
 *
 * Tools for deploying projects to Vercel and managing deployments.
 * Enables agents to deploy, monitor, and configure Vercel projects.
 */

import { z } from 'zod';
import type { ToolDefinition } from './registry.js';

// ============================================================================
// Types
// ============================================================================

/**
 * Vercel deployment state
 */
export type DeploymentState =
  | 'QUEUED'
  | 'BUILDING'
  | 'ERROR'
  | 'INITIALIZING'
  | 'READY'
  | 'CANCELED';

/**
 * Vercel deployment target
 */
export type DeploymentTarget = 'production' | 'preview';

/**
 * Environment variable target
 */
export type EnvTarget = 'production' | 'preview' | 'development';

/**
 * Environment variable type
 */
export type EnvType = 'plain' | 'encrypted' | 'secret' | 'sensitive';

/**
 * Project framework
 */
export type ProjectFramework =
  | 'nextjs'
  | 'gatsby'
  | 'remix'
  | 'astro'
  | 'nuxtjs'
  | 'svelte'
  | 'vite'
  | 'create-react-app'
  | 'angular'
  | 'vue'
  | 'static'
  | null;

/**
 * Vercel project info
 */
export interface VercelProject {
  id: string;
  name: string;
  framework: ProjectFramework;
  createdAt: string;
  updatedAt: string;
  latestDeployments?: VercelDeployment[];
}

/**
 * Vercel deployment info
 */
export interface VercelDeployment {
  id: string;
  name: string;
  url: string;
  state: DeploymentState;
  target: DeploymentTarget | null;
  createdAt: string;
  buildingAt: string | null;
  readyAt: string | null;
  creator: { email: string; username: string };
  meta?: Record<string, string>;
  inspectorUrl: string;
}

/**
 * Environment variable info
 */
export interface VercelEnvVar {
  id: string;
  key: string;
  value: string;
  target: EnvTarget[];
  type: EnvType;
  createdAt: string;
  updatedAt: string;
}

/**
 * Deployment creation options
 */
export interface CreateDeploymentOptions {
  projectId?: string;
  name?: string;
  gitSource?: {
    type: 'github' | 'gitlab' | 'bitbucket';
    owner: string;
    repo: string;
    ref?: string;
  };
  target?: DeploymentTarget;
  withCache?: boolean;
}

/**
 * Vercel API interface
 */
export interface VercelAPI {
  // Projects
  listProjects(): Promise<VercelProject[]>;
  getProject(projectIdOrName: string): Promise<VercelProject>;
  createProject(name: string, framework?: ProjectFramework): Promise<VercelProject>;
  deleteProject(projectIdOrName: string): Promise<void>;

  // Deployments
  listDeployments(
    projectId?: string,
    options?: { limit?: number; target?: DeploymentTarget; state?: DeploymentState }
  ): Promise<VercelDeployment[]>;
  getDeployment(deploymentId: string): Promise<VercelDeployment>;
  createDeployment(options: CreateDeploymentOptions): Promise<VercelDeployment>;
  cancelDeployment(deploymentId: string): Promise<void>;
  deleteDeployment(deploymentId: string): Promise<void>;

  // Environment Variables
  listEnvVars(projectId: string): Promise<VercelEnvVar[]>;
  createEnvVar(
    projectId: string,
    key: string,
    value: string,
    target: EnvTarget[],
    type?: EnvType
  ): Promise<VercelEnvVar>;
  updateEnvVar(
    projectId: string,
    envId: string,
    value: string,
    target?: EnvTarget[]
  ): Promise<VercelEnvVar>;
  deleteEnvVar(projectId: string, envId: string): Promise<void>;

  // Domains
  listDomains(projectId: string): Promise<{ name: string; verified: boolean }[]>;
  addDomain(projectId: string, domain: string): Promise<{ name: string; verified: boolean }>;
  removeDomain(projectId: string, domain: string): Promise<void>;
}

/**
 * Context for Vercel tools
 */
export interface VercelToolContext {
  agentId: string;
  getVercelAPI(): VercelAPI;
}

// ============================================================================
// Tool Definitions
// ============================================================================

/**
 * List Vercel projects
 */
export function createListProjectsTool(): ToolDefinition<VercelToolContext> {
  return {
    name: 'vercel_list_projects',
    description: 'List all Vercel projects',
    schema: z.object({}),
    execute: async (_args, context) => {
      const api = context.getVercelAPI();
      const projects = await api.listProjects();
      return { projects };
    },
  };
}

/**
 * Get project details
 */
export function createGetProjectTool(): ToolDefinition<VercelToolContext> {
  return {
    name: 'vercel_get_project',
    description: 'Get details of a Vercel project',
    schema: z.object({
      projectId: z.string().describe('Project ID or name'),
    }),
    execute: async (args, context) => {
      const api = context.getVercelAPI();
      const project = await api.getProject(args.projectId);
      return { project };
    },
  };
}

/**
 * Create a new project
 */
export function createCreateProjectTool(): ToolDefinition<VercelToolContext> {
  return {
    name: 'vercel_create_project',
    description: 'Create a new Vercel project',
    schema: z.object({
      name: z.string().describe('Project name'),
      framework: z
        .enum([
          'nextjs',
          'gatsby',
          'remix',
          'astro',
          'nuxtjs',
          'svelte',
          'vite',
          'create-react-app',
          'angular',
          'vue',
          'static',
        ])
        .optional()
        .describe('Project framework'),
    }),
    execute: async (args, context) => {
      const api = context.getVercelAPI();
      const project = await api.createProject(args.name, args.framework);
      return { project };
    },
  };
}

/**
 * Deploy to Vercel
 */
export function createDeployTool(): ToolDefinition<VercelToolContext> {
  return {
    name: 'vercel_deploy',
    description: 'Deploy a project to Vercel from a Git repository',
    schema: z.object({
      projectId: z.string().optional().describe('Existing project ID'),
      name: z.string().optional().describe('New project name (if no projectId)'),
      gitSource: z
        .object({
          type: z.enum(['github', 'gitlab', 'bitbucket']).default('github'),
          owner: z.string().describe('Repository owner'),
          repo: z.string().describe('Repository name'),
          ref: z.string().optional().describe('Git ref (branch, tag, or commit)'),
        })
        .optional()
        .describe('Git repository source'),
      target: z
        .enum(['production', 'preview'])
        .optional()
        .describe('Deployment target'),
    }),
    execute: async (args, context) => {
      const api = context.getVercelAPI();

      const deployment = await api.createDeployment({
        projectId: args.projectId,
        name: args.name,
        gitSource: args.gitSource,
        target: args.target,
      });

      return {
        deployment: {
          id: deployment.id,
          url: deployment.url,
          state: deployment.state,
          target: deployment.target,
          inspectorUrl: deployment.inspectorUrl,
        },
      };
    },
  };
}

/**
 * List deployments
 */
export function createListDeploymentsTool(): ToolDefinition<VercelToolContext> {
  return {
    name: 'vercel_list_deployments',
    description: 'List deployments for a project',
    schema: z.object({
      projectId: z.string().optional().describe('Filter by project ID'),
      limit: z.number().optional().describe('Max results (default 20)'),
      target: z.enum(['production', 'preview']).optional().describe('Filter by target'),
      state: z
        .enum(['QUEUED', 'BUILDING', 'ERROR', 'INITIALIZING', 'READY', 'CANCELED'])
        .optional()
        .describe('Filter by state'),
    }),
    execute: async (args, context) => {
      const api = context.getVercelAPI();

      const deployments = await api.listDeployments(args.projectId, {
        limit: args.limit,
        target: args.target,
        state: args.state,
      });

      return { deployments };
    },
  };
}

/**
 * Get deployment status
 */
export function createGetDeploymentTool(): ToolDefinition<VercelToolContext> {
  return {
    name: 'vercel_get_deployment',
    description: 'Get the status and details of a deployment',
    schema: z.object({
      deploymentId: z.string().describe('Deployment ID'),
    }),
    execute: async (args, context) => {
      const api = context.getVercelAPI();
      const deployment = await api.getDeployment(args.deploymentId);
      return { deployment };
    },
  };
}

/**
 * Cancel a deployment
 */
export function createCancelDeploymentTool(): ToolDefinition<VercelToolContext> {
  return {
    name: 'vercel_cancel_deployment',
    description: 'Cancel a running deployment',
    schema: z.object({
      deploymentId: z.string().describe('Deployment ID'),
    }),
    execute: async (args, context) => {
      const api = context.getVercelAPI();
      await api.cancelDeployment(args.deploymentId);
      return { success: true, message: `Deployment ${args.deploymentId} cancelled` };
    },
  };
}

/**
 * Set environment variable
 */
export function createSetEnvTool(): ToolDefinition<VercelToolContext> {
  return {
    name: 'vercel_set_env',
    description: 'Set an environment variable on a Vercel project',
    schema: z.object({
      projectId: z.string().describe('Project ID'),
      key: z.string().describe('Environment variable name'),
      value: z.string().describe('Environment variable value'),
      target: z
        .array(z.enum(['production', 'preview', 'development']))
        .describe('Target environments'),
      type: z
        .enum(['plain', 'encrypted', 'secret', 'sensitive'])
        .optional()
        .describe('Variable type (default: encrypted)'),
    }),
    execute: async (args, context) => {
      const api = context.getVercelAPI();

      const envVar = await api.createEnvVar(
        args.projectId,
        args.key,
        args.value,
        args.target,
        args.type || 'encrypted'
      );

      return {
        success: true,
        envVar: {
          id: envVar.id,
          key: envVar.key,
          target: envVar.target,
          type: envVar.type,
        },
      };
    },
  };
}

/**
 * List environment variables
 */
export function createListEnvTool(): ToolDefinition<VercelToolContext> {
  return {
    name: 'vercel_list_env',
    description: 'List environment variables for a Vercel project',
    schema: z.object({
      projectId: z.string().describe('Project ID'),
    }),
    execute: async (args, context) => {
      const api = context.getVercelAPI();
      const envVars = await api.listEnvVars(args.projectId);

      // Mask values for security
      const masked = envVars.map((env) => ({
        id: env.id,
        key: env.key,
        value: env.value.length > 4 ? '****' + env.value.slice(-4) : '****',
        target: env.target,
        type: env.type,
      }));

      return { envVars: masked };
    },
  };
}

/**
 * Delete environment variable
 */
export function createDeleteEnvTool(): ToolDefinition<VercelToolContext> {
  return {
    name: 'vercel_delete_env',
    description: 'Delete an environment variable from a Vercel project',
    schema: z.object({
      projectId: z.string().describe('Project ID'),
      envId: z.string().describe('Environment variable ID'),
    }),
    execute: async (args, context) => {
      const api = context.getVercelAPI();
      await api.deleteEnvVar(args.projectId, args.envId);
      return { success: true, message: `Environment variable ${args.envId} deleted` };
    },
  };
}

/**
 * Add domain to project
 */
export function createAddDomainTool(): ToolDefinition<VercelToolContext> {
  return {
    name: 'vercel_add_domain',
    description: 'Add a custom domain to a Vercel project',
    schema: z.object({
      projectId: z.string().describe('Project ID'),
      domain: z.string().describe('Domain name (e.g., example.com)'),
    }),
    execute: async (args, context) => {
      const api = context.getVercelAPI();
      const result = await api.addDomain(args.projectId, args.domain);
      return {
        success: true,
        domain: result.name,
        verified: result.verified,
      };
    },
  };
}

/**
 * List domains for project
 */
export function createListDomainsTool(): ToolDefinition<VercelToolContext> {
  return {
    name: 'vercel_list_domains',
    description: 'List custom domains for a Vercel project',
    schema: z.object({
      projectId: z.string().describe('Project ID'),
    }),
    execute: async (args, context) => {
      const api = context.getVercelAPI();
      const domains = await api.listDomains(args.projectId);
      return { domains };
    },
  };
}

// ============================================================================
// Tool Registration
// ============================================================================

/**
 * Get all Vercel tools
 */
export function getVercelTools(): ToolDefinition<VercelToolContext>[] {
  return [
    createListProjectsTool(),
    createGetProjectTool(),
    createCreateProjectTool(),
    createDeployTool(),
    createListDeploymentsTool(),
    createGetDeploymentTool(),
    createCancelDeploymentTool(),
    createSetEnvTool(),
    createListEnvTool(),
    createDeleteEnvTool(),
    createAddDomainTool(),
    createListDomainsTool(),
  ];
}

/**
 * Register all Vercel tools with a registry
 */
export function registerVercelTools(
  registry: { register: (tool: ToolDefinition<VercelToolContext>) => void }
): void {
  for (const tool of getVercelTools()) {
    registry.register(tool);
  }
}
