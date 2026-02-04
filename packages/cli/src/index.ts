#!/usr/bin/env node
/**
 * Cnidarian CLI
 *
 * Command-line interface for Cnidarian AI agents.
 *
 * Commands:
 *   init      - Generate secure secrets and create .env file
 *   start     - Start local services (Docker)
 *   stop      - Stop local services
 *   doctor    - Check system health
 *   chat      - Interactive REPL for chatting with agents
 *   agent     - Agent management (create, list, delete)
 *   memory    - Memory operations (search, store)
 *   config    - Configuration management (get, set)
 *   version   - Show version information
 */

import 'dotenv/config';
import * as readline from 'readline';
import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';
import { execSync, spawn } from 'child_process';

// ============================================================================
// Version and Help
// ============================================================================

const VERSION = '0.1.0';

function showHelp() {
  console.log(`
Cnidarian CLI v${VERSION}

Usage: cnidarian <command> [options]

Commands:
  init            Generate secure secrets and create .env file
  start           Start local services (Docker)
  stop            Stop local services
  doctor          Check system health and dependencies
  chat            Interactive REPL for chatting with agents (default)
  agent <action>  Agent management
  memory <action> Memory operations
  config <action> Configuration management
  version         Show version information
  help            Show this help message

Agent Commands:
  agent list              List all agents
  agent create <name>     Create a new agent
  agent delete <id>       Delete an agent

Memory Commands:
  memory search <query>   Search memories
  memory store <content>  Store a memory

Config Commands:
  config get <key>        Get a configuration value
  config set <key> <val>  Set a configuration value
  config list             List all configuration

Options:
  --help, -h      Show help for a command
  --version, -v   Show version number
  --dry-run       (init) Print secrets without saving
  --yes, -y       (init) Skip confirmation prompts
  --force, -f     (init) Overwrite existing .env file

Examples:
  cnidarian init              # Generate secrets interactively
  cnidarian start             # Start Docker services
  cnidarian doctor            # Check system health
  cnidarian chat              # Start interactive chat
  cnidarian agent list        # List all agents
  cnidarian memory search "typescript preferences"

Documentation: https://docs.cnidarian.org
`);
}

// ============================================================================
// Utility Functions
// ============================================================================

function getCnidarianDir(): string {
  return path.join(os.homedir(), '.cnidarian');
}

function ensureCnidarianDir(): string {
  const dir = getCnidarianDir();
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return dir;
}

function getConfigPath(): string {
  return path.join(getCnidarianDir(), 'config.json');
}

function loadConfig(): Record<string, unknown> {
  const configPath = getConfigPath();
  if (fs.existsSync(configPath)) {
    return JSON.parse(fs.readFileSync(configPath, 'utf-8'));
  }
  return {};
}

function saveConfig(config: Record<string, unknown>): void {
  ensureCnidarianDir();
  fs.writeFileSync(getConfigPath(), JSON.stringify(config, null, 2));
}

function commandExists(command: string): boolean {
  try {
    execSync(`which ${command}`, { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

// ============================================================================
// Secret Generation
// ============================================================================

function generateSecureKey(bytes: number = 32): string {
  return crypto.randomBytes(bytes).toString('base64url');
}

function generateSecurePassword(length: number = 32): string {
  const charset = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*';
  const randomBytes = crypto.randomBytes(length);
  let password = '';
  for (let i = 0; i < length; i++) {
    password += charset[randomBytes[i] % charset.length];
  }
  return password;
}

function generateSecrets(): Record<string, string> {
  return {
    ENCRYPTION_KEY: generateSecureKey(32),
    JWT_SECRET: generateSecureKey(32),
    TOKEN_SECRET: generateSecureKey(32),
    POSTGRES_PASSWORD: generateSecurePassword(24),
  };
}

function createEnvContent(secrets: Record<string, string>): string {
  return `# Cnidarian Environment Configuration
# Generated on ${new Date().toISOString()}
# KEEP THIS FILE SECRET - DO NOT COMMIT TO VERSION CONTROL

# ============================================================================
# REQUIRED SECRETS (auto-generated)
# ============================================================================
ENCRYPTION_KEY=${secrets.ENCRYPTION_KEY}
JWT_SECRET=${secrets.JWT_SECRET}
TOKEN_SECRET=${secrets.TOKEN_SECRET}

# ============================================================================
# Database
# ============================================================================
POSTGRES_USER=cnidarian
POSTGRES_PASSWORD=${secrets.POSTGRES_PASSWORD}
POSTGRES_DB=cnidarian
POSTGRES_PORT=5432

# Uncomment to use a full connection URL instead:
# DATABASE_URL=postgresql://cnidarian:${secrets.POSTGRES_PASSWORD}@localhost:5432/cnidarian

# ============================================================================
# Optional Configuration
# ============================================================================

# LLM Providers
OLLAMA_HOST=http://127.0.0.1:11434
OLLAMA_MODEL=qwen2.5:72b
# OPENAI_API_KEY=
# ANTHROPIC_API_KEY=

# Messaging Channels
# TELEGRAM_BOT_TOKEN=
# DISCORD_BOT_TOKEN=
# WHATSAPP_ACCESS_TOKEN=

# Web3 / Privy
# PRIVY_APP_ID=
# PRIVY_APP_SECRET=

# API Server
API_PORT=3001
WEB_PORT=3000
CORS_ORIGIN=http://localhost:3000
`;
}

// ============================================================================
// Init Command
// ============================================================================

async function initCommand(args: string[]) {
  const dryRun = args.includes('--dry-run');
  const yes = args.includes('--yes') || args.includes('-y');
  const force = args.includes('--force') || args.includes('-f');

  console.log(`
╔═══════════════════════════════════════════════════════════════╗
║                     Cnidarian Setup                           ║
╚═══════════════════════════════════════════════════════════════╝
`);

  // Generate secrets
  console.log('Generating secure secrets...\n');
  const secrets = generateSecrets();

  // Display generated secrets
  console.log('Generated Secrets:');
  console.log('─'.repeat(60));
  for (const [key, value] of Object.entries(secrets)) {
    console.log(`${key}=${value}`);
  }
  console.log('─'.repeat(60));

  if (dryRun) {
    console.log('\n[Dry Run] Secrets generated but not saved.');
    console.log('Remove --dry-run to save to .env file.');
    return;
  }

  // Check if .env exists
  const envPath = path.join(process.cwd(), '.env');
  if (fs.existsSync(envPath) && !force) {
    console.log('\n Warning: .env file already exists.');

    if (!yes) {
      const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout,
      });

      const answer = await new Promise<string>((resolve) => {
        rl.question('Overwrite existing .env file? [y/N] ', resolve);
      });
      rl.close();

      if (answer.toLowerCase() !== 'y' && answer.toLowerCase() !== 'yes') {
        console.log('Aborted. Use --force to overwrite without prompting.');
        return;
      }
    }
  }

  // Write .env file
  const envContent = createEnvContent(secrets);
  fs.writeFileSync(envPath, envContent);

  console.log(`
Secrets saved to .env

Next steps:
  1. Review the .env file and customize as needed
  2. Start services: cnidarian start
  3. Run the CLI: cnidarian chat

IMPORTANT: Keep your .env file secret!
  - Add .env to .gitignore
  - Never commit secrets to version control
  - Use different secrets for production

Documentation: https://docs.cnidarian.org/getting-started
`);
}

// ============================================================================
// Start Command
// ============================================================================

async function startCommand(_args: string[]) {
  console.log('Starting Cnidarian services...\n');

  // Check for docker-compose
  const hasDockerCompose = commandExists('docker-compose') || commandExists('docker');
  if (!hasDockerCompose) {
    console.error('Error: Docker is not installed or not in PATH.');
    console.log('Install Docker: https://docs.docker.com/get-docker/');
    process.exit(1);
  }

  // Check for .env file
  const envPath = path.join(process.cwd(), '.env');
  if (!fs.existsSync(envPath)) {
    console.log('Warning: No .env file found.');
    console.log('Run "cnidarian init" to generate one.\n');
  }

  // Check for docker-compose.yml
  const composePath = path.join(process.cwd(), 'docker-compose.yml');
  if (!fs.existsSync(composePath)) {
    console.error('Error: docker-compose.yml not found in current directory.');
    process.exit(1);
  }

  console.log('Starting Docker services...');

  try {
    const composeCmd = commandExists('docker-compose') ? 'docker-compose' : 'docker compose';
    const child = spawn(composeCmd.split(' ')[0], [...composeCmd.split(' ').slice(1), 'up', '-d'], {
      stdio: 'inherit',
      shell: true,
    });

    child.on('close', (code) => {
      if (code === 0) {
        console.log('\nServices started successfully!');
        console.log('Run "cnidarian doctor" to check service health.');
      } else {
        console.error(`\nDocker compose exited with code ${code}`);
      }
    });
  } catch (error) {
    console.error('Failed to start services:', error);
    process.exit(1);
  }
}

// ============================================================================
// Stop Command
// ============================================================================

async function stopCommand(_args: string[]) {
  console.log('Stopping Cnidarian services...\n');

  const composePath = path.join(process.cwd(), 'docker-compose.yml');
  if (!fs.existsSync(composePath)) {
    console.error('Error: docker-compose.yml not found in current directory.');
    process.exit(1);
  }

  try {
    const composeCmd = commandExists('docker-compose') ? 'docker-compose' : 'docker compose';
    const child = spawn(composeCmd.split(' ')[0], [...composeCmd.split(' ').slice(1), 'down'], {
      stdio: 'inherit',
      shell: true,
    });

    child.on('close', (code) => {
      if (code === 0) {
        console.log('\nServices stopped successfully!');
      } else {
        console.error(`\nDocker compose exited with code ${code}`);
      }
    });
  } catch (error) {
    console.error('Failed to stop services:', error);
    process.exit(1);
  }
}

// ============================================================================
// Doctor Command
// ============================================================================

async function doctorCommand(_args: string[]) {
  console.log(`
╔═══════════════════════════════════════════════════════════════╗
║                   Cnidarian Health Check                      ║
╚═══════════════════════════════════════════════════════════════╝
`);

  const checks: Array<{ name: string; status: 'pass' | 'warn' | 'fail'; message: string }> = [];

  // Check Node.js version
  const nodeVersion = process.version;
  const nodeMajor = parseInt(nodeVersion.slice(1).split('.')[0]);
  if (nodeMajor >= 20) {
    checks.push({ name: 'Node.js', status: 'pass', message: `${nodeVersion} (>= 20 required)` });
  } else {
    checks.push({ name: 'Node.js', status: 'fail', message: `${nodeVersion} (>= 20 required)` });
  }

  // Check Docker
  if (commandExists('docker')) {
    try {
      const dockerVersion = execSync('docker --version', { encoding: 'utf-8' }).trim();
      checks.push({ name: 'Docker', status: 'pass', message: dockerVersion });
    } catch {
      checks.push({ name: 'Docker', status: 'warn', message: 'Installed but not running' });
    }
  } else {
    checks.push({ name: 'Docker', status: 'warn', message: 'Not installed (optional)' });
  }

  // Check .env file
  const envPath = path.join(process.cwd(), '.env');
  if (fs.existsSync(envPath)) {
    checks.push({ name: '.env file', status: 'pass', message: 'Found' });
  } else {
    checks.push({ name: '.env file', status: 'warn', message: 'Not found - run "cnidarian init"' });
  }

  // Check required secrets
  const requiredSecrets = ['ENCRYPTION_KEY', 'JWT_SECRET', 'TOKEN_SECRET'];
  const missingSecrets = requiredSecrets.filter(s => !process.env[s]);
  if (missingSecrets.length === 0) {
    checks.push({ name: 'Secrets', status: 'pass', message: 'All required secrets set' });
  } else {
    checks.push({ name: 'Secrets', status: 'fail', message: `Missing: ${missingSecrets.join(', ')}` });
  }

  // Check Ollama
  const ollamaHost = process.env.OLLAMA_HOST ?? 'http://127.0.0.1:11434';
  try {
    const response = await fetch(`${ollamaHost}/api/tags`);
    if (response.ok) {
      checks.push({ name: 'Ollama', status: 'pass', message: `Connected at ${ollamaHost}` });
    } else {
      checks.push({ name: 'Ollama', status: 'warn', message: `Not responding at ${ollamaHost}` });
    }
  } catch {
    checks.push({ name: 'Ollama', status: 'warn', message: `Not available at ${ollamaHost}` });
  }

  // Check database
  if (process.env.DATABASE_URL) {
    checks.push({ name: 'Database', status: 'pass', message: 'DATABASE_URL configured (PostgreSQL)' });
  } else {
    const sqlitePath = path.join(getCnidarianDir(), 'data.db');
    if (fs.existsSync(sqlitePath)) {
      checks.push({ name: 'Database', status: 'pass', message: 'SQLite fallback active' });
    } else {
      checks.push({ name: 'Database', status: 'warn', message: 'Using SQLite fallback (not created yet)' });
    }
  }

  // Check Cnidarian directory
  const cnidarianDir = getCnidarianDir();
  if (fs.existsSync(cnidarianDir)) {
    checks.push({ name: 'Data directory', status: 'pass', message: cnidarianDir });
  } else {
    checks.push({ name: 'Data directory', status: 'warn', message: 'Will be created on first use' });
  }

  // Print results
  console.log('Dependency Checks:');
  console.log('─'.repeat(60));

  for (const check of checks) {
    const icon = check.status === 'pass' ? '[PASS]' : check.status === 'warn' ? '[WARN]' : '[FAIL]';
    console.log(`${icon} ${check.name.padEnd(15)} ${check.message}`);
  }

  console.log('─'.repeat(60));

  const failed = checks.filter(c => c.status === 'fail').length;
  const warned = checks.filter(c => c.status === 'warn').length;

  if (failed > 0) {
    console.log(`\n${failed} check(s) failed. Please fix the issues above.`);
    process.exit(1);
  } else if (warned > 0) {
    console.log(`\n${warned} warning(s). Some features may not work.`);
  } else {
    console.log('\nAll checks passed! Cnidarian is ready.');
  }
}

// ============================================================================
// Agent Command
// ============================================================================

async function agentCommand(args: string[]) {
  const action = args[0]?.toLowerCase();

  switch (action) {
    case 'list':
      console.log('Listing agents...\n');
      console.log('(Agent list would be fetched from API)');
      console.log('No agents found. Create one with: cnidarian agent create <name>');
      break;

    case 'create':
      const name = args[1];
      if (!name) {
        console.error('Error: Agent name required.');
        console.log('Usage: cnidarian agent create <name>');
        process.exit(1);
      }
      console.log(`Creating agent "${name}"...`);
      console.log('(Would create agent via API)');
      break;

    case 'delete':
      const id = args[1];
      if (!id) {
        console.error('Error: Agent ID required.');
        console.log('Usage: cnidarian agent delete <id>');
        process.exit(1);
      }
      console.log(`Deleting agent ${id}...`);
      console.log('(Would delete agent via API)');
      break;

    default:
      console.log('Agent Commands:');
      console.log('  cnidarian agent list              List all agents');
      console.log('  cnidarian agent create <name>     Create a new agent');
      console.log('  cnidarian agent delete <id>       Delete an agent');
  }
}

// ============================================================================
// Memory Command
// ============================================================================

async function memoryCommand(args: string[]) {
  const action = args[0]?.toLowerCase();

  switch (action) {
    case 'search':
      const query = args.slice(1).join(' ');
      if (!query) {
        console.error('Error: Search query required.');
        console.log('Usage: cnidarian memory search <query>');
        process.exit(1);
      }
      console.log(`Searching memories for: "${query}"...`);
      console.log('(Would search via memory client)');
      console.log('No results found.');
      break;

    case 'store':
      const content = args.slice(1).join(' ');
      if (!content) {
        console.error('Error: Content required.');
        console.log('Usage: cnidarian memory store <content>');
        process.exit(1);
      }
      console.log(`Storing memory: "${content.substring(0, 50)}..."...`);
      console.log('(Would store via memory client)');
      break;

    default:
      console.log('Memory Commands:');
      console.log('  cnidarian memory search <query>   Search memories');
      console.log('  cnidarian memory store <content>  Store a memory');
  }
}

// ============================================================================
// Config Command
// ============================================================================

async function configCommand(args: string[]) {
  const action = args[0]?.toLowerCase();

  switch (action) {
    case 'get':
      const key = args[1];
      if (!key) {
        console.error('Error: Key required.');
        console.log('Usage: cnidarian config get <key>');
        process.exit(1);
      }
      const config = loadConfig();
      if (key in config) {
        console.log(`${key}=${JSON.stringify(config[key])}`);
      } else {
        console.log(`Key "${key}" not found.`);
      }
      break;

    case 'set':
      const setKey = args[1];
      const setValue = args[2];
      if (!setKey || setValue === undefined) {
        console.error('Error: Key and value required.');
        console.log('Usage: cnidarian config set <key> <value>');
        process.exit(1);
      }
      const currentConfig = loadConfig();
      currentConfig[setKey] = setValue;
      saveConfig(currentConfig);
      console.log(`Set ${setKey}=${setValue}`);
      break;

    case 'list':
      const allConfig = loadConfig();
      if (Object.keys(allConfig).length === 0) {
        console.log('No configuration set.');
      } else {
        console.log('Configuration:');
        for (const [k, v] of Object.entries(allConfig)) {
          console.log(`  ${k}=${JSON.stringify(v)}`);
        }
      }
      break;

    default:
      console.log('Config Commands:');
      console.log('  cnidarian config get <key>        Get a configuration value');
      console.log('  cnidarian config set <key> <val>  Set a configuration value');
      console.log('  cnidarian config list             List all configuration');
  }
}

// ============================================================================
// Chat Command
// ============================================================================

async function chatCommand() {
  // Dynamic imports for chat-specific dependencies
  const { createSimpleGraph, OllamaLLMProvider, ToolRegistry, calculatorTool, currentTimeTool } =
    await import('@cnidarian/orchestrator');
  const { loadTemplate } = await import('@cnidarian/core');

  const OLLAMA_HOST = process.env.OLLAMA_HOST ?? 'http://127.0.0.1:11434';
  const OLLAMA_MODEL = process.env.OLLAMA_MODEL ?? 'qwen2.5:72b';

  console.log(`
╔═══════════════════════════════════════════════════════════════╗
║                                                               ║
║   ██████╗███╗   ██╗██╗██████╗  █████╗ ██████╗ ██╗ █████╗ ███╗ ║
║  ██╔════╝████╗  ██║██║██╔══██╗██╔══██╗██╔══██╗██║██╔══██╗████╗║
║  ██║     ██╔██╗ ██║██║██║  ██║███████║██████╔╝██║███████║██╔██║
║  ██║     ██║╚██╗██║██║██║  ██║██╔══██║██╔══██╗██║██╔══██║█║╚██║
║  ╚██████╗██║ ╚████║██║██████╔╝██║  ██║██║  ██║██║██║  ██║█║ ╚█║
║   ╚═════╝╚═╝  ╚═══╝╚═╝╚═════╝ ╚═╝  ╚═╝╚═╝  ╚═╝╚═╝╚═╝  ╚═╝╚═╝ ║
║                                                               ║
╚═══════════════════════════════════════════════════════════════╝
`);

  console.log('Initializing Cnidarian agent...\n');

  // Load templates for system prompt
  let systemPrompt = '';
  try {
    const [soul, agents, ethics] = await Promise.all([
      loadTemplate('SOUL.md'),
      loadTemplate('AGENTS.md'),
      loadTemplate('ETHICS.md'),
    ]);
    systemPrompt = `${soul}\n\n${agents}\n\n${ethics}`;
    console.log('[OK] Loaded agent templates (SOUL, AGENTS, ETHICS)');
  } catch (error) {
    console.log('[WARN] Could not load templates, using default persona');
    systemPrompt = `You are Cnidarian, a helpful AI assistant. You are:
- Honest and transparent
- Helpful and efficient
- Security-conscious
- Respectful of user privacy`;
  }

  // Initialize LLM provider
  console.log(`[OK] Using Ollama at ${OLLAMA_HOST}`);
  console.log(`[OK] Model: ${OLLAMA_MODEL}`);

  const llmProvider = new OllamaLLMProvider({
    host: OLLAMA_HOST,
    model: OLLAMA_MODEL,
  });

  // Create tool registry with built-in tools
  const toolRegistry = new ToolRegistry();
  toolRegistry.register(calculatorTool);
  toolRegistry.register(currentTimeTool);

  // Create the agent graph
  const graph = createSimpleGraph({
    llmProvider,
    systemPrompt,
    tools: toolRegistry,
  });

  console.log('[OK] Agent graph initialized');
  const toolNames = toolRegistry.list().map((t: { name: string }) => t.name);
  console.log(`[OK] Tools available: ${toolNames.join(', ')}`);
  console.log('\n' + '─'.repeat(60));
  console.log('Type your message and press Enter. Type "exit" to quit.');
  console.log('─'.repeat(60) + '\n');

  // Create readline interface
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    prompt: '\x1b[36mYou:\x1b[0m ',
  });

  // Track conversation messages
  const messages: Array<{ role: 'user' | 'assistant'; content: string }> = [];

  rl.prompt();

  rl.on('line', async (line) => {
    const input = line.trim();

    if (input.toLowerCase() === 'exit' || input.toLowerCase() === 'quit') {
      console.log('\nGoodbye!\n');
      rl.close();
      process.exit(0);
    }

    if (!input) {
      rl.prompt();
      return;
    }

    // Add user message
    messages.push({ role: 'user', content: input });

    try {
      console.log('\n\x1b[33mCnidarian:\x1b[0m Thinking...');

      // Invoke the graph
      const result = await graph.invoke({
        messages,
        systemPrompt,
      });

      // Get response
      const response = result.response ?? result.error ?? 'No response generated.';

      // Add assistant message
      messages.push({ role: 'assistant', content: response });

      // Clear "Thinking..." and print response
      process.stdout.write('\x1b[1A\x1b[2K'); // Move up and clear line
      console.log(`\x1b[33mCnidarian:\x1b[0m ${response}\n`);
    } catch (error) {
      console.error(
        '\n\x1b[31mError:\x1b[0m',
        error instanceof Error ? error.message : 'Unknown error'
      );
      console.log('');
    }

    rl.prompt();
  });

  rl.on('close', () => {
    process.exit(0);
  });
}

// ============================================================================
// Main
// ============================================================================

async function main() {
  const args = process.argv.slice(2);
  const command = args[0]?.toLowerCase();

  // Version flag
  if (args.includes('--version') || args.includes('-v')) {
    console.log(`cnidarian v${VERSION}`);
    process.exit(0);
  }

  // Help flag
  if (args.includes('--help') || args.includes('-h') || command === 'help') {
    showHelp();
    process.exit(0);
  }

  // Route to command
  switch (command) {
    case 'init':
      await initCommand(args.slice(1));
      break;

    case 'start':
      await startCommand(args.slice(1));
      break;

    case 'stop':
      await stopCommand(args.slice(1));
      break;

    case 'doctor':
      await doctorCommand(args.slice(1));
      break;

    case 'agent':
      await agentCommand(args.slice(1));
      break;

    case 'memory':
      await memoryCommand(args.slice(1));
      break;

    case 'config':
      await configCommand(args.slice(1));
      break;

    case 'version':
      console.log(`cnidarian v${VERSION}`);
      break;

    case 'chat':
    case undefined:
      await chatCommand();
      break;

    default:
      console.error(`Unknown command: ${command}`);
      console.log('Run "cnidarian help" for usage information.');
      process.exit(1);
  }
}

// Run
main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
