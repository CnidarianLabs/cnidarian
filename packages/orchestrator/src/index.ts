/**
 * @cnidarian/orchestrator
 *
 * LangGraph-based orchestration for Cnidarian agents.
 */

// Graph
export { createBaseGraph, createSimpleGraph } from './graph/base.js';
export type { BaseGraphConfig, CompiledGraph } from './graph/base.js';

// State
export {
  createInitialState,
  validateState,
  defaultAgentState,
  messagesReducer,
  toolCallsReducer,
  toolResultsReducer,
} from './graph/state.js';
export type { AgentState, ToolResult } from './graph/state.js';

// Nodes
export { createEntryNode, routeFromEntry } from './nodes/entry.js';
export { createToolNode, routeFromTools } from './nodes/tools.js';
export {
  createLLMNode,
  routeFromLLM,
  MockLLMProvider,
  OllamaLLMProvider,
} from './nodes/llm.js';
export type { LLMProvider, LLMResponse, LLMMessage, LLMToolCall } from './nodes/llm.js';
export { createMemoryNode, routeFromMemory, MockMemoryProvider } from './nodes/memory.js';
export type { MemoryProvider, MemorySearchResult } from './nodes/memory.js';
export { createExitNode, defaultResponseFormatter } from './nodes/exit.js';

// Tools
export {
  ToolRegistry,
  defaultToolRegistry,
  calculatorTool,
  currentTimeTool,
} from './tools/registry.js';
export type { ToolDefinition, RegisteredTool } from './tools/registry.js';

// Browser Tools
export {
  createBrowserNavigateTool,
  createBrowserScreenshotTool,
  createBrowserClickTool,
  createBrowserTypeTool,
  createBrowserExtractTextTool,
  createBrowserExtractLinksTool,
  createBrowserExtractFormsTool,
  createBrowserWaitTool,
  createBrowserScrollTool,
  createBrowserSelectTool,
  createBrowserHoverTool,
  createBrowserElementExistsTool,
  createBrowserGetTextTool,
  createBrowserBackTool,
  createBrowserForwardTool,
  createBrowserReloadTool,
  registerBrowserTools,
  getBrowserTools,
} from './tools/browser.js';
export type {
  BrowserToolContext,
  BrowserSession,
  BrowserSessionManager,
} from './tools/browser.js';

// Vision Tools
export {
  createAnalyzeScreenshotTool,
  createIdentifyElementsTool,
  createSuggestActionTool,
  createCompareScreenshotsTool,
  createExtractTextFromImageTool,
  registerVisionTools,
  getVisionTools,
  MockVisionProvider,
  OpenAIVisionProvider,
  AnthropicVisionProvider,
} from './tools/vision.js';
export type {
  VisionProvider,
  VisionRequest,
  VisionResponse,
  VisionToolContext,
  PageAnalysis,
  InteractiveElement,
  SuggestedAction,
  OpenAIVisionConfig,
  AnthropicVisionConfig,
} from './tools/vision.js';

// IDE Tools
export {
  createIDEReadFileTool,
  createIDEWriteFileTool,
  createIDEEditFileTool,
  createIDEDeleteFileTool,
  createIDEListFilesTool,
  createIDEExistsTool,
  createIDERunCommandTool,
  createIDESearchFilesTool,
  createIDECreateDirectoryTool,
  registerIDETools,
  getIDETools,
} from './tools/ide.js';
export type {
  Workspace,
  WorkspaceManager,
  IDEToolContext,
  FileInfo,
  CommandResult,
  CommandOptions,
} from './tools/ide.js';

// Git Tools
export {
  createGitCloneTool,
  createGitStatusTool,
  createGitAddTool,
  createGitCommitTool,
  createGitPushTool,
  createGitPullTool,
  createGitFetchTool,
  createGitCheckoutTool,
  createGitBranchTool,
  createGitCreateBranchTool,
  createGitDeleteBranchTool,
  createGitLogTool,
  createGitDiffTool,
  createGitCreatePRTool,
  registerGitTools,
  getGitTools,
} from './tools/git.js';
export type {
  GitStatus,
  GitLogEntry,
  GitBranch,
  PullRequestInfo,
  GitOperations,
  GitHubAPI,
  GitToolContext,
} from './tools/git.js';

// Scaffold Tools
export {
  createListTemplatesToolTool,
  createGetTemplateToolTool,
  createScaffoldProjectTool,
  registerScaffoldTools,
  getScaffoldTools,
  BUILT_IN_TEMPLATES,
} from './tools/scaffold.js';
export type {
  ProjectTemplate,
  ScaffoldToolContext,
  ScaffoldResult,
} from './tools/scaffold.js';

// MCP (Model Context Protocol)
export {
  MCPClient,
  MCPServerConfigSchema,
  MemoryBank,
  MEMORY_BANK_CONFIG,
  createMemoryBank,
  setupMemoryBank,
  syncMemoryToBank,
} from './mcp/index.js';
export type {
  MCPServerConfig,
  MCPServerStatus,
  MCPServerInfo,
  MCPCapabilities,
  MCPToolDefinition,
  MCPResourceDefinition,
  MCPPromptDefinition,
  MCPPromptArgument,
  MCPToolResult,
  MCPContent,
  MCPClientEvents,
  MemoryBankEntry,
  MemoryBankSearchResult,
  MemoryBankOptions,
  MemoryClient as MCPMemoryClient,
} from './mcp/index.js';

// GitHub Actions Tools
export {
  createListWorkflowTemplatesTool,
  createGetWorkflowTemplateTool,
  createWorkflowFileTool,
  createListWorkflowsTool,
  createTriggerWorkflowTool,
  createListWorkflowRunsTool,
  createGetWorkflowRunStatusTool,
  createGetWorkflowLogsTool,
  createCancelWorkflowRunTool,
  createRerunWorkflowTool,
  getGitHubActionsTools,
  registerGitHubActionsTools,
  workflowTemplates,
} from './tools/github-actions.js';
export type {
  GitHubActionsAPI,
  GitHubActionsToolContext,
  WorkflowFile,
  WorkflowRun,
  WorkflowJob,
  WorkflowStep,
  WorkflowRunStatus,
  WorkflowRunConclusion,
} from './tools/github-actions.js';

// Vercel Tools
export {
  createListProjectsTool,
  createGetProjectTool,
  createCreateProjectTool,
  createDeployTool,
  createListDeploymentsTool,
  createGetDeploymentTool,
  createCancelDeploymentTool,
  createSetEnvTool,
  createListEnvTool,
  createDeleteEnvTool,
  createAddDomainTool,
  createListDomainsTool,
  getVercelTools,
  registerVercelTools,
} from './tools/vercel.js';
export type {
  VercelAPI,
  VercelToolContext,
  VercelProject,
  VercelDeployment,
  VercelEnvVar,
  DeploymentState,
  DeploymentTarget,
  EnvTarget,
  EnvType,
  ProjectFramework,
  CreateDeploymentOptions,
} from './tools/vercel.js';
