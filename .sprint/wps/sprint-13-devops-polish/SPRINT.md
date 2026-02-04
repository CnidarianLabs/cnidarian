# Sprint 13: DevOps Tooling & Polish

**Duration**: Week 13
**Goal**: Enable agents to deploy code and polish the platform

---

## Sprint Overview

| Metric | Value |
|--------|-------|
| Total Points | 18 |
| Completed | 18 |
| Remaining | 0 |
| Status | **COMPLETE** |

---

## Stories

### DevOps Tooling (Gap 10)

| ID | Title | Points | Tests | Status |
|----|-------|--------|-------|--------|
| US-13-001 | GitHub Actions Integration | 5 | 26 | **DONE** |
| US-13-002 | Vercel Deployment | 5 | 19 | **DONE** |
| US-13-003 | Environment Management | 3 | 56 | **DONE** |
| **Subtotal** | | **13** | | |

### Platform Polish

| ID | Title | Points | Tests | Status |
|----|-------|--------|-------|--------|
| US-13-004 | WhatsApp Adapter | 3 | 29 | **DONE** |
| US-13-005 | Documentation Site (GitBook) | 2 | 35 pages | **DONE** |
| **Subtotal** | | **5** | | |

---

## Definition of Done

### US-13-001: GitHub Actions Integration
- [x] `github_create_workflow` tool creates workflow file
- [x] `github_trigger_workflow` tool dispatches workflow
- [x] `github_get_workflow_status` tool checks run status
- [x] `github_get_workflow_logs` tool retrieves logs
- [x] Workflow templates for common CI/CD patterns (6 templates)
- [x] Tests written and passing (26 tests)

### US-13-002: Vercel Deployment
- [x] `vercel_deploy` tool deploys to Vercel
- [x] `vercel_get_deployment` tool checks status
- [x] `vercel_list_deployments` tool lists deployments
- [x] `vercel_set_env` tool manages environment variables
- [x] Framework detection support (Next.js, static, etc.)
- [x] Tests written and passing (19 tests)

### US-13-003: Environment Management
- [x] Secure env var storage (AES-256-GCM encrypted)
- [x] Per-environment configs (dev, staging, prod)
- [x] Env var export as .env file
- [x] Masked values in API responses (shows last 4 chars)
- [x] Never expose values in logs
- [x] Tests written and passing (56 tests: 32 service + 24 routes)

### US-13-004: WhatsApp Adapter
- [x] Meta Business API integration
- [x] Webhook handler for messages
- [x] Send text messages
- [x] Send media (images, documents, video, audio)
- [x] Template message support
- [x] Interactive button/list messages
- [x] Tests written and passing (29 tests)

### US-13-005: Documentation Site (GitBook)
- [x] GitBook setup with SUMMARY.md and .gitbook.yaml
- [x] Getting started guide (installation, quickstart, first-agent)
- [x] API reference (REST, WebSocket, authentication)
- [x] Agent configuration guide (agents, channels, memory, tools)
- [x] Deployment guide (Docker, Vercel, environment variables)
- [x] Architecture overview (packages, data-flow, security)
- [x] Package documentation (8 packages)
- [x] Guides (custom-tools, channel-adapters, web3-verification, mcp-integration)
- [x] Total: 35 documentation pages

---

## Technical Architecture

### GitHub Actions Tools

```typescript
// packages/orchestrator/src/tools/github.ts
import { Octokit } from '@octokit/rest';

export const githubCreateWorkflowTool: ToolDefinition = {
  name: 'github_create_workflow',
  description: 'Create a GitHub Actions workflow file',
  schema: z.object({
    owner: z.string(),
    repo: z.string(),
    path: z.string().default('.github/workflows/ci.yml'),
    content: z.string(),
    message: z.string().default('Add CI workflow'),
  }),
  execute: async (args, context) => {
    const octokit = new Octokit({ auth: context.githubToken });

    await octokit.repos.createOrUpdateFileContents({
      owner: args.owner,
      repo: args.repo,
      path: args.path,
      message: args.message,
      content: Buffer.from(args.content).toString('base64'),
    });

    return { success: true, path: args.path };
  },
};

export const githubTriggerWorkflowTool: ToolDefinition = {
  name: 'github_trigger_workflow',
  description: 'Trigger a GitHub Actions workflow',
  schema: z.object({
    owner: z.string(),
    repo: z.string(),
    workflow_id: z.string(),
    ref: z.string().default('main'),
    inputs: z.record(z.string()).optional(),
  }),
  execute: async (args, context) => {
    const octokit = new Octokit({ auth: context.githubToken });

    await octokit.actions.createWorkflowDispatch({
      owner: args.owner,
      repo: args.repo,
      workflow_id: args.workflow_id,
      ref: args.ref,
      inputs: args.inputs,
    });

    return { success: true, workflow_id: args.workflow_id };
  },
};

// Workflow templates
export const workflowTemplates = {
  'node-ci': `
name: Node.js CI
on:
  push:
    branches: [main]
  pull_request:
    branches: [main]
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
      - run: npm ci
      - run: npm test
`,
  'deploy-vercel': `
name: Deploy to Vercel
on:
  push:
    branches: [main]
jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: amondnet/vercel-action@v25
        with:
          vercel-token: \${{ secrets.VERCEL_TOKEN }}
          vercel-org-id: \${{ secrets.VERCEL_ORG_ID }}
          vercel-project-id: \${{ secrets.VERCEL_PROJECT_ID }}
`,
};
```

### Vercel Deployment Tools

```typescript
// packages/orchestrator/src/tools/vercel.ts
import { Vercel } from '@vercel/sdk';

export const vercelDeployTool: ToolDefinition = {
  name: 'vercel_deploy',
  description: 'Deploy a project to Vercel',
  schema: z.object({
    projectId: z.string().optional(),
    gitSource: z.object({
      type: z.literal('github'),
      owner: z.string(),
      repo: z.string(),
      ref: z.string().optional(),
    }).optional(),
    target: z.enum(['production', 'preview']).default('preview'),
  }),
  execute: async (args, context) => {
    const vercel = new Vercel({ accessToken: context.vercelToken });

    const deployment = await vercel.deployments.create({
      name: args.projectId,
      gitSource: args.gitSource,
      target: args.target,
    });

    return {
      id: deployment.id,
      url: deployment.url,
      state: deployment.state,
    };
  },
};

export const vercelSetEnvTool: ToolDefinition = {
  name: 'vercel_set_env',
  description: 'Set environment variable on Vercel project',
  schema: z.object({
    projectId: z.string(),
    key: z.string(),
    value: z.string(),
    target: z.array(z.enum(['production', 'preview', 'development'])),
    type: z.enum(['plain', 'encrypted', 'secret']).default('encrypted'),
  }),
  execute: async (args, context) => {
    const vercel = new Vercel({ accessToken: context.vercelToken });

    await vercel.projects.createEnv(args.projectId, {
      key: args.key,
      value: args.value,
      target: args.target,
      type: args.type,
    });

    return { success: true, key: args.key };
  },
};
```

### Environment Management

```typescript
// packages/api/src/services/environments.ts
export class EnvironmentManager {
  constructor(
    private encryption: EncryptionService,
    private db: Database
  ) {}

  async createEnvironment(
    projectId: string,
    name: string,
    variables: Record<string, string>
  ): Promise<Environment> {
    // Encrypt all values
    const encrypted: Record<string, string> = {};
    for (const [key, value] of Object.entries(variables)) {
      encrypted[key] = await this.encryption.encrypt(value);
    }

    const env = await this.db.environments.create({
      projectId,
      name,
      variables: encrypted,
    });

    return { ...env, variables }; // Return decrypted for UI
  }

  async getEnvironment(envId: string): Promise<Environment | null> {
    const env = await this.db.environments.findById(envId);
    if (!env) return null;

    // Decrypt values for display (masked)
    const decrypted: Record<string, string> = {};
    for (const [key, value] of Object.entries(env.variables)) {
      const plain = await this.encryption.decrypt(value);
      decrypted[key] = this.mask(plain);
    }

    return { ...env, variables: decrypted };
  }

  async injectEnvVars(
    envId: string,
    target: 'vercel' | 'github' | 'local'
  ): Promise<void> {
    const env = await this.db.environments.findById(envId);
    if (!env) throw new Error('Environment not found');

    for (const [key, encryptedValue] of Object.entries(env.variables)) {
      const value = await this.encryption.decrypt(encryptedValue);

      switch (target) {
        case 'vercel':
          await vercelSetEnv(env.projectId, key, value);
          break;
        case 'github':
          await githubSetSecret(env.projectId, key, value);
          break;
        case 'local':
          // Write to .env file in workspace
          break;
      }
    }
  }

  private mask(value: string): string {
    if (value.length <= 4) return '****';
    return '****' + value.slice(-4);
  }
}
```

### WhatsApp Adapter

```typescript
// packages/gateway/src/adapters/whatsapp.ts
import { WhatsAppBusinessAPI } from 'whatsapp-business-api';

export class WhatsAppAdapter implements ChannelAdapter {
  private client: WhatsAppBusinessAPI;

  constructor(private bridge: GatewayBridge) {
    this.client = new WhatsAppBusinessAPI({
      accessToken: process.env.WHATSAPP_ACCESS_TOKEN!,
      phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID!,
    });
  }

  async handleWebhook(req: Request): Promise<void> {
    const { entry } = req.body;

    for (const e of entry) {
      for (const change of e.changes) {
        if (change.field === 'messages') {
          for (const message of change.value.messages || []) {
            await this.processMessage(message, change.value.contacts[0]);
          }
        }
      }
    }
  }

  private async processMessage(message: WhatsAppMessage, contact: Contact): Promise<void> {
    const parsed = this.parseMessage(message, contact);
    const response = await this.bridge.processMessage(parsed);
    await this.sendMessage(message.from, response.content);
  }

  async sendMessage(to: string, text: string): Promise<void> {
    await this.client.messages.send({
      to,
      type: 'text',
      text: { body: text },
    });
  }

  async sendMedia(to: string, mediaUrl: string, caption?: string): Promise<void> {
    await this.client.messages.send({
      to,
      type: 'image',
      image: { link: mediaUrl, caption },
    });
  }
}
```

---

## Dependencies

```bash
# GitHub
pnpm --filter @cnidarian/orchestrator add @octokit/rest

# Vercel
pnpm --filter @cnidarian/orchestrator add @vercel/sdk

# WhatsApp
pnpm --filter @cnidarian/gateway add whatsapp-business-api

# Documentation
pnpm create next-app docs --template nextra
```

---

## References

- Tech Debt: `.sprint/TECH_DEBT.md` (Gap 10)
- GitHub API: https://docs.github.com/en/rest
- Vercel API: https://vercel.com/docs/rest-api
- WhatsApp Business API: https://developers.facebook.com/docs/whatsapp

---

## Blockers

- Vercel token required
- GitHub token with workflow scope
- Meta Business verification for WhatsApp

---

## Notes

- DevOps tools are high-value for full autonomy
- WhatsApp has complex verification process
- Documentation helps onboarding
- This is the final planned sprint
- Future sprints focus on user feedback
