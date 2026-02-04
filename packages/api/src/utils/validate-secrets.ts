/**
 * Startup Secret Validation
 *
 * Validates that all required secrets are present and properly configured
 * before the application starts. Provides helpful error messages for setup.
 */

export interface ValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

export interface SecretConfig {
  name: string;
  envVar: string;
  minLength?: number;
  required?: boolean;
  description?: string;
}

// ============================================================================
// Required Secrets Configuration
// ============================================================================

const REQUIRED_SECRETS: SecretConfig[] = [
  {
    name: 'Encryption Key',
    envVar: 'ENCRYPTION_KEY',
    minLength: 32,
    required: true,
    description: 'Used for AES-256-GCM encryption of sensitive data',
  },
  {
    name: 'JWT Secret',
    envVar: 'JWT_SECRET',
    minLength: 32,
    required: true,
    description: 'Used for signing JWT authentication tokens',
  },
  {
    name: 'Token Secret',
    envVar: 'TOKEN_SECRET',
    minLength: 32,
    required: true,
    description: 'Used for signing workspace access tokens',
  },
];

const OPTIONAL_SECRETS: SecretConfig[] = [
  {
    name: 'Database URL',
    envVar: 'DATABASE_URL',
    required: false,
    description: 'PostgreSQL connection string (falls back to SQLite if not set)',
  },
  {
    name: 'OpenAI API Key',
    envVar: 'OPENAI_API_KEY',
    required: false,
    description: 'Required for OpenAI models',
  },
  {
    name: 'Anthropic API Key',
    envVar: 'ANTHROPIC_API_KEY',
    required: false,
    description: 'Required for Claude models',
  },
];

// ============================================================================
// Validation Functions
// ============================================================================

/**
 * Validate a single secret
 */
function validateSecret(config: SecretConfig): { error?: string; warning?: string } {
  const value = process.env[config.envVar];

  if (!value) {
    if (config.required) {
      return {
        error: `${config.name} (${config.envVar}) is not set. ${config.description || ''}`,
      };
    } else {
      return {
        warning: `${config.name} (${config.envVar}) is not set. ${config.description || ''}`,
      };
    }
  }

  if (config.minLength && value.length < config.minLength) {
    return {
      error: `${config.name} (${config.envVar}) must be at least ${config.minLength} characters. Current length: ${value.length}`,
    };
  }

  return {};
}

/**
 * Validate all required secrets
 */
export function validateSecrets(): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  // Check required secrets
  for (const secret of REQUIRED_SECRETS) {
    const result = validateSecret(secret);
    if (result.error) errors.push(result.error);
    if (result.warning) warnings.push(result.warning);
  }

  // Check optional secrets (warnings only)
  for (const secret of OPTIONAL_SECRETS) {
    const result = validateSecret(secret);
    if (result.warning) warnings.push(result.warning);
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

/**
 * Check if validation should be skipped (for testing)
 */
function shouldSkipValidation(): boolean {
  return (
    process.env.SKIP_SECRET_VALIDATION === 'true' ||
    process.env.NODE_ENV === 'test' ||
    process.argv.includes('--skip-validation')
  );
}

/**
 * Validate secrets and exit if invalid
 *
 * Call this at application startup to ensure all required
 * secrets are properly configured.
 *
 * @throws Never returns if validation fails (calls process.exit)
 */
export function validateSecretsOrExit(): void {
  if (shouldSkipValidation()) {
    console.log('[Cnidarian] Secret validation skipped (testing mode)');
    return;
  }

  const result = validateSecrets();

  // Print warnings
  if (result.warnings.length > 0) {
    console.log('\n[Cnidarian] Configuration Warnings:');
    for (const warning of result.warnings) {
      console.log(`  ⚠️  ${warning}`);
    }
    console.log('');
  }

  // Handle errors
  if (!result.valid) {
    console.error('\n╔═══════════════════════════════════════════════════════════════╗');
    console.error('║              Cnidarian Startup Failed                         ║');
    console.error('╚═══════════════════════════════════════════════════════════════╝\n');
    console.error('Missing or invalid required secrets:\n');

    for (const error of result.errors) {
      console.error(`  ❌ ${error}`);
    }

    console.error('\n┌───────────────────────────────────────────────────────────────┐');
    console.error('│ How to fix:                                                   │');
    console.error('│                                                               │');
    console.error('│ 1. Run: npx cnidarian init                                    │');
    console.error('│    This will generate secure secrets and create a .env file  │');
    console.error('│                                                               │');
    console.error('│ 2. Or manually set environment variables:                     │');
    console.error('│    export ENCRYPTION_KEY="your-32-char-key-here"              │');
    console.error('│    export JWT_SECRET="your-32-char-key-here"                  │');
    console.error('│    export TOKEN_SECRET="your-32-char-key-here"                │');
    console.error('│                                                               │');
    console.error('│ 3. To skip validation (testing only):                         │');
    console.error('│    export SKIP_SECRET_VALIDATION=true                         │');
    console.error('│    or run with: --skip-validation                             │');
    console.error('└───────────────────────────────────────────────────────────────┘');
    console.error('\nDocumentation: https://docs.cnidarian.org/getting-started\n');

    process.exit(1);
  }

  console.log('[Cnidarian] Secret validation passed');
}

/**
 * Get validation status without exiting
 *
 * Useful for health checks and diagnostics.
 */
export function getValidationStatus(): {
  valid: boolean;
  configured: string[];
  missing: string[];
} {
  const configured: string[] = [];
  const missing: string[] = [];

  for (const secret of [...REQUIRED_SECRETS, ...OPTIONAL_SECRETS]) {
    const value = process.env[secret.envVar];
    if (value) {
      configured.push(secret.envVar);
    } else if (secret.required) {
      missing.push(secret.envVar);
    }
  }

  return {
    valid: missing.length === 0,
    configured,
    missing,
  };
}
