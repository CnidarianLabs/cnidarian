/**
 * Environment Management Service
 *
 * Provides secure storage and management of environment variables
 * with encryption, per-environment configs, and injection capabilities.
 */

import { z } from 'zod';
import crypto from 'crypto';

// ============================================================================
// Types
// ============================================================================

/**
 * Environment target (where variables apply)
 */
export type EnvironmentTarget = 'development' | 'staging' | 'production';

/**
 * Environment variable schema
 */
export const EnvironmentVariableSchema = z.object({
  id: z.string(),
  key: z.string().min(1),
  value: z.string(), // Encrypted
  targets: z.array(z.enum(['development', 'staging', 'production'])),
  sensitive: z.boolean().default(true),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type EnvironmentVariable = z.infer<typeof EnvironmentVariableSchema>;

/**
 * Environment (a collection of variables for a project)
 */
export interface Environment {
  id: string;
  projectId: string;
  name: string;
  description?: string;
  variables: EnvironmentVariable[];
  createdAt: string;
  updatedAt: string;
}

/**
 * Create environment request
 */
export interface CreateEnvironmentRequest {
  projectId: string;
  name: string;
  description?: string;
}

/**
 * Add variable request
 */
export interface AddVariableRequest {
  key: string;
  value: string;
  targets: EnvironmentTarget[];
  sensitive?: boolean;
}

/**
 * Update variable request
 */
export interface UpdateVariableRequest {
  value?: string;
  targets?: EnvironmentTarget[];
  sensitive?: boolean;
}

/**
 * Masked variable (safe to send to client)
 */
export interface MaskedVariable {
  id: string;
  key: string;
  valueHint: string;
  targets: EnvironmentTarget[];
  sensitive: boolean;
  createdAt: string;
  updatedAt: string;
}

/**
 * Decrypted variable (for injection)
 */
export interface DecryptedVariable {
  key: string;
  value: string;
  targets: EnvironmentTarget[];
}

// ============================================================================
// Encryption Service
// ============================================================================

/**
 * Encryption service interface
 */
export interface EncryptionService {
  encrypt(plaintext: string): Promise<string>;
  decrypt(ciphertext: string): Promise<string>;
}

/**
 * AES-256-GCM encryption implementation
 */
export class AESEncryptionService implements EncryptionService {
  private key: Buffer;

  constructor(encryptionKey: string) {
    // Derive a 32-byte key from the provided key
    this.key = crypto.scryptSync(encryptionKey, 'cnidarian-salt', 32);
  }

  async encrypt(plaintext: string): Promise<string> {
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv('aes-256-gcm', this.key, iv);

    let encrypted = cipher.update(plaintext, 'utf8', 'base64');
    encrypted += cipher.final('base64');

    const authTag = cipher.getAuthTag();

    // Combine iv + authTag + encrypted data
    const result = Buffer.concat([
      iv,
      authTag,
      Buffer.from(encrypted, 'base64'),
    ]).toString('base64');

    return result;
  }

  async decrypt(ciphertext: string): Promise<string> {
    const data = Buffer.from(ciphertext, 'base64');

    const iv = data.subarray(0, 16);
    const authTag = data.subarray(16, 32);
    const encrypted = data.subarray(32);

    const decipher = crypto.createDecipheriv('aes-256-gcm', this.key, iv);
    decipher.setAuthTag(authTag);

    let decrypted = decipher.update(encrypted);
    decrypted = Buffer.concat([decrypted, decipher.final()]);

    return decrypted.toString('utf8');
  }
}

/**
 * Mock encryption for testing
 */
export class MockEncryptionService implements EncryptionService {
  async encrypt(plaintext: string): Promise<string> {
    return Buffer.from(`encrypted:${plaintext}`).toString('base64');
  }

  async decrypt(ciphertext: string): Promise<string> {
    const decoded = Buffer.from(ciphertext, 'base64').toString('utf8');
    return decoded.replace('encrypted:', '');
  }
}

// ============================================================================
// Environment Store Interface
// ============================================================================

/**
 * Storage interface for environments
 */
export interface EnvironmentStore {
  createEnvironment(data: CreateEnvironmentRequest): Promise<Environment>;
  getEnvironment(id: string): Promise<Environment | null>;
  getEnvironmentsByProject(projectId: string): Promise<Environment[]>;
  updateEnvironment(id: string, data: Partial<CreateEnvironmentRequest>): Promise<Environment | null>;
  deleteEnvironment(id: string): Promise<boolean>;

  addVariable(environmentId: string, variable: EnvironmentVariable): Promise<Environment | null>;
  updateVariable(environmentId: string, variableId: string, updates: Partial<EnvironmentVariable>): Promise<Environment | null>;
  deleteVariable(environmentId: string, variableId: string): Promise<boolean>;
}

/**
 * In-memory store for testing
 */
export class InMemoryEnvironmentStore implements EnvironmentStore {
  private environments: Map<string, Environment> = new Map();

  async createEnvironment(data: CreateEnvironmentRequest): Promise<Environment> {
    const id = `env_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const now = new Date().toISOString();

    const environment: Environment = {
      id,
      projectId: data.projectId,
      name: data.name,
      description: data.description,
      variables: [],
      createdAt: now,
      updatedAt: now,
    };

    this.environments.set(id, environment);
    return environment;
  }

  async getEnvironment(id: string): Promise<Environment | null> {
    return this.environments.get(id) || null;
  }

  async getEnvironmentsByProject(projectId: string): Promise<Environment[]> {
    return Array.from(this.environments.values()).filter(
      (env) => env.projectId === projectId
    );
  }

  async updateEnvironment(
    id: string,
    data: Partial<CreateEnvironmentRequest>
  ): Promise<Environment | null> {
    const env = this.environments.get(id);
    if (!env) return null;

    const updated = {
      ...env,
      ...data,
      updatedAt: new Date().toISOString(),
    };

    this.environments.set(id, updated);
    return updated;
  }

  async deleteEnvironment(id: string): Promise<boolean> {
    return this.environments.delete(id);
  }

  async addVariable(
    environmentId: string,
    variable: EnvironmentVariable
  ): Promise<Environment | null> {
    const env = this.environments.get(environmentId);
    if (!env) return null;

    env.variables.push(variable);
    env.updatedAt = new Date().toISOString();

    return env;
  }

  async updateVariable(
    environmentId: string,
    variableId: string,
    updates: Partial<EnvironmentVariable>
  ): Promise<Environment | null> {
    const env = this.environments.get(environmentId);
    if (!env) return null;

    const varIndex = env.variables.findIndex((v) => v.id === variableId);
    if (varIndex === -1) return null;

    env.variables[varIndex] = {
      ...env.variables[varIndex],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    env.updatedAt = new Date().toISOString();

    return env;
  }

  async deleteVariable(environmentId: string, variableId: string): Promise<boolean> {
    const env = this.environments.get(environmentId);
    if (!env) return false;

    const initialLength = env.variables.length;
    env.variables = env.variables.filter((v) => v.id !== variableId);
    env.updatedAt = new Date().toISOString();

    return env.variables.length < initialLength;
  }

  // For testing - clear all data
  clear(): void {
    this.environments.clear();
  }
}

// ============================================================================
// Environment Manager
// ============================================================================

/**
 * Environment manager for secure env var operations
 */
export class EnvironmentManager {
  constructor(
    private store: EnvironmentStore,
    private encryption: EncryptionService
  ) {}

  /**
   * Create a new environment
   */
  async createEnvironment(data: CreateEnvironmentRequest): Promise<Environment> {
    return this.store.createEnvironment(data);
  }

  /**
   * Get environment with masked variables
   */
  async getEnvironment(id: string): Promise<(Omit<Environment, 'variables'> & { variables: MaskedVariable[] }) | null> {
    const env = await this.store.getEnvironment(id);
    if (!env) return null;

    const maskedVariables = await Promise.all(
      env.variables.map((v) => this.maskVariable(v))
    );

    return {
      ...env,
      variables: maskedVariables,
    };
  }

  /**
   * Get environments for a project
   */
  async getEnvironmentsByProject(projectId: string): Promise<Environment[]> {
    return this.store.getEnvironmentsByProject(projectId);
  }

  /**
   * Add a variable to an environment
   */
  async addVariable(
    environmentId: string,
    data: AddVariableRequest
  ): Promise<MaskedVariable | null> {
    // Check for duplicate key
    const env = await this.store.getEnvironment(environmentId);
    if (!env) return null;

    const existingKey = env.variables.find((v) => v.key === data.key);
    if (existingKey) {
      throw new Error(`Variable "${data.key}" already exists`);
    }

    // Encrypt the value
    const encryptedValue = await this.encryption.encrypt(data.value);

    const now = new Date().toISOString();
    const variable: EnvironmentVariable = {
      id: `var_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      key: data.key,
      value: encryptedValue,
      targets: data.targets,
      sensitive: data.sensitive ?? true,
      createdAt: now,
      updatedAt: now,
    };

    const updated = await this.store.addVariable(environmentId, variable);
    if (!updated) return null;

    return this.maskVariable(variable);
  }

  /**
   * Update a variable
   */
  async updateVariable(
    environmentId: string,
    variableId: string,
    data: UpdateVariableRequest
  ): Promise<MaskedVariable | null> {
    const updates: Partial<EnvironmentVariable> = {};

    if (data.value !== undefined) {
      updates.value = await this.encryption.encrypt(data.value);
    }
    if (data.targets !== undefined) {
      updates.targets = data.targets;
    }
    if (data.sensitive !== undefined) {
      updates.sensitive = data.sensitive;
    }

    const updated = await this.store.updateVariable(environmentId, variableId, updates);
    if (!updated) return null;

    const variable = updated.variables.find((v) => v.id === variableId);
    if (!variable) return null;

    return this.maskVariable(variable);
  }

  /**
   * Delete a variable
   */
  async deleteVariable(environmentId: string, variableId: string): Promise<boolean> {
    return this.store.deleteVariable(environmentId, variableId);
  }

  /**
   * Delete an environment
   */
  async deleteEnvironment(id: string): Promise<boolean> {
    return this.store.deleteEnvironment(id);
  }

  /**
   * Get decrypted variables for injection (internal use only)
   */
  async getDecryptedVariables(
    environmentId: string,
    target?: EnvironmentTarget
  ): Promise<DecryptedVariable[]> {
    const env = await this.store.getEnvironment(environmentId);
    if (!env) return [];

    const filtered = target
      ? env.variables.filter((v) => v.targets.includes(target))
      : env.variables;

    return Promise.all(
      filtered.map(async (v) => ({
        key: v.key,
        value: await this.encryption.decrypt(v.value),
        targets: v.targets,
      }))
    );
  }

  /**
   * Export variables as .env format
   */
  async exportAsEnvFile(
    environmentId: string,
    target?: EnvironmentTarget
  ): Promise<string> {
    const variables = await this.getDecryptedVariables(environmentId, target);

    const lines = variables.map((v) => {
      // Escape special characters and wrap in quotes if needed
      const escapedValue = v.value.includes(' ') || v.value.includes('"')
        ? `"${v.value.replace(/"/g, '\\"')}"`
        : v.value;
      return `${v.key}=${escapedValue}`;
    });

    return lines.join('\n');
  }

  /**
   * Mask a variable for safe display
   */
  private async maskVariable(variable: EnvironmentVariable): Promise<MaskedVariable> {
    let valueHint = '****';

    if (!variable.sensitive) {
      // For non-sensitive vars, show full value
      try {
        valueHint = await this.encryption.decrypt(variable.value);
      } catch {
        valueHint = '****';
      }
    } else {
      // For sensitive vars, show last 4 chars
      try {
        const decrypted = await this.encryption.decrypt(variable.value);
        valueHint = decrypted.length > 4
          ? '****' + decrypted.slice(-4)
          : '****';
      } catch {
        valueHint = '****';
      }
    }

    return {
      id: variable.id,
      key: variable.key,
      valueHint,
      targets: variable.targets,
      sensitive: variable.sensitive,
      createdAt: variable.createdAt,
      updatedAt: variable.updatedAt,
    };
  }
}

// ============================================================================
// Factory Functions
// ============================================================================

/**
 * Create an environment manager with defaults
 */
export function createEnvironmentManager(
  encryptionKey?: string,
  store?: EnvironmentStore
): EnvironmentManager {
  const encryption = encryptionKey
    ? new AESEncryptionService(encryptionKey)
    : new MockEncryptionService();

  const envStore = store || new InMemoryEnvironmentStore();

  return new EnvironmentManager(envStore, encryption);
}

/**
 * Create in-memory store (for testing)
 */
export function createInMemoryEnvironmentStore(): InMemoryEnvironmentStore {
  return new InMemoryEnvironmentStore();
}
