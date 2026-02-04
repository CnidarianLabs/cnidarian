import { randomUUID } from 'crypto';
import crypto from 'crypto';
import type { ApiKey, CreateKeyRequest, KeyStore } from '../types.js';

// ============================================================================
// Encryption Configuration
// ============================================================================

/**
 * Get encryption key from environment - REQUIRED in production
 * For testing, use TEST_ENCRYPTION_KEY or set ENCRYPTION_KEY
 */
function getEncryptionKey(): string {
  const key = process.env.ENCRYPTION_KEY || process.env.TEST_ENCRYPTION_KEY;
  if (!key) {
    throw new Error(
      'ENCRYPTION_KEY environment variable is required. ' +
      'Run "cnidarian init" to generate secure secrets.'
    );
  }
  if (key.length < 32) {
    throw new Error(
      'ENCRYPTION_KEY must be at least 32 characters. ' +
      'Run "cnidarian init" to generate a secure key.'
    );
  }
  return key;
}

// ============================================================================
// AES-256-GCM Encryption Service
// ============================================================================

/**
 * AES-256-GCM encryption for API keys
 *
 * Security features:
 * - 256-bit encryption key derived via scrypt
 * - Random 16-byte IV per encryption (prevents pattern detection)
 * - 16-byte authentication tag (ensures integrity)
 * - Base64 encoding for storage
 */
class KeyEncryptionService {
  private key: Buffer;

  constructor(encryptionKey: string) {
    // Derive a 32-byte key using scrypt (memory-hard KDF)
    this.key = crypto.scryptSync(encryptionKey, 'cnidarian-key-store-salt', 32);
  }

  /**
   * Encrypt a plaintext string using AES-256-GCM
   * Returns: base64(iv + authTag + ciphertext)
   */
  encrypt(plaintext: string): string {
    // Generate random IV for each encryption
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv('aes-256-gcm', this.key, iv);

    let encrypted = cipher.update(plaintext, 'utf8', 'base64');
    encrypted += cipher.final('base64');

    const authTag = cipher.getAuthTag();

    // Combine: iv (16) + authTag (16) + encrypted data
    const result = Buffer.concat([
      iv,
      authTag,
      Buffer.from(encrypted, 'base64'),
    ]).toString('base64');

    return result;
  }

  /**
   * Decrypt a ciphertext string encrypted with AES-256-GCM
   */
  decrypt(ciphertext: string): string {
    const data = Buffer.from(ciphertext, 'base64');

    // Extract components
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

// Singleton encryption service (lazy initialization)
let encryptionService: KeyEncryptionService | null = null;

function getEncryptionService(): KeyEncryptionService {
  if (!encryptionService) {
    encryptionService = new KeyEncryptionService(getEncryptionKey());
  }
  return encryptionService;
}

// ============================================================================
// Helper Functions
// ============================================================================

function getHint(key: string): string {
  // Show last 4 characters as hint
  return key.slice(-4);
}

// ============================================================================
// Key Store Implementation
// ============================================================================

/**
 * Creates an in-memory key store with AES-256-GCM encryption
 */
export function createInMemoryKeyStore(): KeyStore {
  const keys = new Map<string, ApiKey>();

  return {
    async create(data: CreateKeyRequest, ownerId = 'default'): Promise<ApiKey> {
      const id = randomUUID();
      const service = getEncryptionService();

      const apiKey: ApiKey = {
        id,
        ownerId,
        provider: data.provider,
        keyEncrypted: service.encrypt(data.key),
        hint: getHint(data.key),
        name: data.name || null,
        createdAt: new Date(),
      };

      keys.set(id, apiKey);
      return apiKey;
    },

    async findById(id: string): Promise<ApiKey | null> {
      return keys.get(id) || null;
    },

    async findAll(ownerId?: string): Promise<ApiKey[]> {
      const allKeys = Array.from(keys.values());
      if (ownerId) {
        return allKeys.filter((k) => k.ownerId === ownerId);
      }
      return allKeys;
    },

    async delete(id: string): Promise<boolean> {
      return keys.delete(id);
    },

    async getDecryptedKey(id: string): Promise<string | null> {
      const apiKey = keys.get(id);
      if (!apiKey) return null;

      const service = getEncryptionService();
      return service.decrypt(apiKey.keyEncrypted);
    },
  };
}

// Export for testing
export { KeyEncryptionService };
