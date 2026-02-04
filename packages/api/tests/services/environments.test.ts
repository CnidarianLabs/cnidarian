/**
 * Tests for Environment Management Service
 */
import { describe, it, expect, beforeEach } from 'vitest';
import {
  EnvironmentManager,
  AESEncryptionService,
  MockEncryptionService,
  InMemoryEnvironmentStore,
  createEnvironmentManager,
  createInMemoryEnvironmentStore,
  type EnvironmentTarget,
} from '../../src/services/environments.js';

describe('Environment Management Service', () => {
  describe('AESEncryptionService', () => {
    it('encrypts and decrypts values correctly', async () => {
      const service = new AESEncryptionService('test-encryption-key-12345');
      const plaintext = 'my-secret-api-key';

      const encrypted = await service.encrypt(plaintext);
      const decrypted = await service.decrypt(encrypted);

      expect(encrypted).not.toBe(plaintext);
      expect(decrypted).toBe(plaintext);
    });

    it('produces different ciphertexts for same plaintext', async () => {
      const service = new AESEncryptionService('test-encryption-key-12345');
      const plaintext = 'same-value';

      const encrypted1 = await service.encrypt(plaintext);
      const encrypted2 = await service.encrypt(plaintext);

      expect(encrypted1).not.toBe(encrypted2); // Due to random IV
    });

    it('handles special characters', async () => {
      const service = new AESEncryptionService('test-key');
      const plaintext = 'key=value&special="chars"\\n\t';

      const encrypted = await service.encrypt(plaintext);
      const decrypted = await service.decrypt(encrypted);

      expect(decrypted).toBe(plaintext);
    });

    it('handles empty strings', async () => {
      const service = new AESEncryptionService('test-key');

      const encrypted = await service.encrypt('');
      const decrypted = await service.decrypt(encrypted);

      expect(decrypted).toBe('');
    });

    it('handles long values', async () => {
      const service = new AESEncryptionService('test-key');
      const plaintext = 'a'.repeat(10000);

      const encrypted = await service.encrypt(plaintext);
      const decrypted = await service.decrypt(encrypted);

      expect(decrypted).toBe(plaintext);
    });
  });

  describe('MockEncryptionService', () => {
    it('encrypts and decrypts correctly', async () => {
      const service = new MockEncryptionService();
      const plaintext = 'test-value';

      const encrypted = await service.encrypt(plaintext);
      const decrypted = await service.decrypt(encrypted);

      expect(decrypted).toBe(plaintext);
    });
  });

  describe('InMemoryEnvironmentStore', () => {
    let store: InMemoryEnvironmentStore;

    beforeEach(() => {
      store = new InMemoryEnvironmentStore();
    });

    it('creates environment', async () => {
      const env = await store.createEnvironment({
        projectId: 'proj_1',
        name: 'Production',
        description: 'Production environment',
      });

      expect(env.id).toBeDefined();
      expect(env.projectId).toBe('proj_1');
      expect(env.name).toBe('Production');
      expect(env.description).toBe('Production environment');
      expect(env.variables).toEqual([]);
    });

    it('gets environment by ID', async () => {
      const created = await store.createEnvironment({
        projectId: 'proj_1',
        name: 'Test',
      });

      const retrieved = await store.getEnvironment(created.id);

      expect(retrieved).toEqual(created);
    });

    it('returns null for non-existent environment', async () => {
      const result = await store.getEnvironment('non-existent');

      expect(result).toBeNull();
    });

    it('gets environments by project', async () => {
      await store.createEnvironment({ projectId: 'proj_1', name: 'Dev' });
      await store.createEnvironment({ projectId: 'proj_1', name: 'Prod' });
      await store.createEnvironment({ projectId: 'proj_2', name: 'Dev' });

      const proj1Envs = await store.getEnvironmentsByProject('proj_1');
      const proj2Envs = await store.getEnvironmentsByProject('proj_2');

      expect(proj1Envs).toHaveLength(2);
      expect(proj2Envs).toHaveLength(1);
    });

    it('updates environment', async () => {
      const created = await store.createEnvironment({
        projectId: 'proj_1',
        name: 'Old Name',
      });

      const updated = await store.updateEnvironment(created.id, {
        name: 'New Name',
        description: 'Added description',
      });

      expect(updated?.name).toBe('New Name');
      expect(updated?.description).toBe('Added description');
    });

    it('deletes environment', async () => {
      const created = await store.createEnvironment({
        projectId: 'proj_1',
        name: 'Test',
      });

      const deleted = await store.deleteEnvironment(created.id);
      const retrieved = await store.getEnvironment(created.id);

      expect(deleted).toBe(true);
      expect(retrieved).toBeNull();
    });

    it('adds variable to environment', async () => {
      const env = await store.createEnvironment({
        projectId: 'proj_1',
        name: 'Test',
      });

      const updated = await store.addVariable(env.id, {
        id: 'var_1',
        key: 'API_KEY',
        value: 'encrypted',
        targets: ['production'],
        sensitive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });

      expect(updated?.variables).toHaveLength(1);
      expect(updated?.variables[0].key).toBe('API_KEY');
    });

    it('updates variable', async () => {
      const env = await store.createEnvironment({
        projectId: 'proj_1',
        name: 'Test',
      });

      await store.addVariable(env.id, {
        id: 'var_1',
        key: 'API_KEY',
        value: 'old-value',
        targets: ['production'],
        sensitive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });

      const updated = await store.updateVariable(env.id, 'var_1', {
        value: 'new-value',
        targets: ['production', 'staging'],
      });

      expect(updated?.variables[0].value).toBe('new-value');
      expect(updated?.variables[0].targets).toEqual(['production', 'staging']);
    });

    it('deletes variable', async () => {
      const env = await store.createEnvironment({
        projectId: 'proj_1',
        name: 'Test',
      });

      await store.addVariable(env.id, {
        id: 'var_1',
        key: 'API_KEY',
        value: 'encrypted',
        targets: ['production'],
        sensitive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });

      const deleted = await store.deleteVariable(env.id, 'var_1');
      const retrieved = await store.getEnvironment(env.id);

      expect(deleted).toBe(true);
      expect(retrieved?.variables).toHaveLength(0);
    });
  });

  describe('EnvironmentManager', () => {
    let manager: EnvironmentManager;
    let store: InMemoryEnvironmentStore;

    beforeEach(() => {
      store = new InMemoryEnvironmentStore();
      manager = new EnvironmentManager(store, new MockEncryptionService());
    });

    describe('createEnvironment', () => {
      it('creates new environment', async () => {
        const env = await manager.createEnvironment({
          projectId: 'proj_1',
          name: 'Production',
        });

        expect(env.id).toBeDefined();
        expect(env.name).toBe('Production');
      });
    });

    describe('getEnvironment', () => {
      it('returns environment with masked variables', async () => {
        const env = await manager.createEnvironment({
          projectId: 'proj_1',
          name: 'Test',
        });

        await manager.addVariable(env.id, {
          key: 'SECRET_KEY',
          value: 'super-secret-value-12345',
          targets: ['production'],
          sensitive: true,
        });

        const retrieved = await manager.getEnvironment(env.id);

        expect(retrieved?.variables[0].key).toBe('SECRET_KEY');
        expect(retrieved?.variables[0].valueHint).toBe('****2345');
      });

      it('shows full value for non-sensitive variables', async () => {
        const env = await manager.createEnvironment({
          projectId: 'proj_1',
          name: 'Test',
        });

        await manager.addVariable(env.id, {
          key: 'DEBUG',
          value: 'true',
          targets: ['development'],
          sensitive: false,
        });

        const retrieved = await manager.getEnvironment(env.id);

        expect(retrieved?.variables[0].valueHint).toBe('true');
      });
    });

    describe('addVariable', () => {
      it('adds variable with encryption', async () => {
        const env = await manager.createEnvironment({
          projectId: 'proj_1',
          name: 'Test',
        });

        const variable = await manager.addVariable(env.id, {
          key: 'API_KEY',
          value: 'sk_live_abc123',
          targets: ['production', 'staging'],
        });

        expect(variable?.key).toBe('API_KEY');
        expect(variable?.targets).toEqual(['production', 'staging']);
        expect(variable?.sensitive).toBe(true);
      });

      it('prevents duplicate keys', async () => {
        const env = await manager.createEnvironment({
          projectId: 'proj_1',
          name: 'Test',
        });

        await manager.addVariable(env.id, {
          key: 'API_KEY',
          value: 'value1',
          targets: ['production'],
        });

        await expect(
          manager.addVariable(env.id, {
            key: 'API_KEY',
            value: 'value2',
            targets: ['production'],
          })
        ).rejects.toThrow('already exists');
      });

      it('returns null for non-existent environment', async () => {
        const result = await manager.addVariable('non-existent', {
          key: 'KEY',
          value: 'value',
          targets: ['production'],
        });

        expect(result).toBeNull();
      });
    });

    describe('updateVariable', () => {
      it('updates variable value', async () => {
        const env = await manager.createEnvironment({
          projectId: 'proj_1',
          name: 'Test',
        });

        const variable = await manager.addVariable(env.id, {
          key: 'API_KEY',
          value: 'old-value',
          targets: ['production'],
        });

        const updated = await manager.updateVariable(env.id, variable!.id, {
          value: 'new-value-12345',
        });

        expect(updated?.valueHint).toBe('****2345');
      });

      it('updates targets', async () => {
        const env = await manager.createEnvironment({
          projectId: 'proj_1',
          name: 'Test',
        });

        const variable = await manager.addVariable(env.id, {
          key: 'API_KEY',
          value: 'value',
          targets: ['production'],
        });

        const updated = await manager.updateVariable(env.id, variable!.id, {
          targets: ['production', 'staging', 'development'],
        });

        expect(updated?.targets).toEqual(['production', 'staging', 'development']);
      });
    });

    describe('deleteVariable', () => {
      it('deletes variable', async () => {
        const env = await manager.createEnvironment({
          projectId: 'proj_1',
          name: 'Test',
        });

        const variable = await manager.addVariable(env.id, {
          key: 'API_KEY',
          value: 'value',
          targets: ['production'],
        });

        const deleted = await manager.deleteVariable(env.id, variable!.id);
        const retrieved = await manager.getEnvironment(env.id);

        expect(deleted).toBe(true);
        expect(retrieved?.variables).toHaveLength(0);
      });
    });

    describe('getDecryptedVariables', () => {
      it('returns decrypted values', async () => {
        const env = await manager.createEnvironment({
          projectId: 'proj_1',
          name: 'Test',
        });

        await manager.addVariable(env.id, {
          key: 'SECRET',
          value: 'actual-secret-value',
          targets: ['production'],
        });

        const decrypted = await manager.getDecryptedVariables(env.id);

        expect(decrypted[0].key).toBe('SECRET');
        expect(decrypted[0].value).toBe('actual-secret-value');
      });

      it('filters by target', async () => {
        const env = await manager.createEnvironment({
          projectId: 'proj_1',
          name: 'Test',
        });

        await manager.addVariable(env.id, {
          key: 'PROD_KEY',
          value: 'prod-value',
          targets: ['production'],
        });

        await manager.addVariable(env.id, {
          key: 'DEV_KEY',
          value: 'dev-value',
          targets: ['development'],
        });

        const prodVars = await manager.getDecryptedVariables(env.id, 'production');
        const devVars = await manager.getDecryptedVariables(env.id, 'development');

        expect(prodVars).toHaveLength(1);
        expect(prodVars[0].key).toBe('PROD_KEY');
        expect(devVars).toHaveLength(1);
        expect(devVars[0].key).toBe('DEV_KEY');
      });
    });

    describe('exportAsEnvFile', () => {
      it('exports variables as .env format', async () => {
        const env = await manager.createEnvironment({
          projectId: 'proj_1',
          name: 'Test',
        });

        await manager.addVariable(env.id, {
          key: 'DATABASE_URL',
          value: 'postgres://localhost:5432/db',
          targets: ['production'],
        });

        await manager.addVariable(env.id, {
          key: 'API_KEY',
          value: 'sk_live_abc123',
          targets: ['production'],
        });

        const envFile = await manager.exportAsEnvFile(env.id);

        expect(envFile).toContain('DATABASE_URL=postgres://localhost:5432/db');
        expect(envFile).toContain('API_KEY=sk_live_abc123');
      });

      it('escapes values with spaces', async () => {
        const env = await manager.createEnvironment({
          projectId: 'proj_1',
          name: 'Test',
        });

        await manager.addVariable(env.id, {
          key: 'MESSAGE',
          value: 'Hello World',
          targets: ['production'],
        });

        const envFile = await manager.exportAsEnvFile(env.id);

        expect(envFile).toContain('MESSAGE="Hello World"');
      });

      it('filters by target', async () => {
        const env = await manager.createEnvironment({
          projectId: 'proj_1',
          name: 'Test',
        });

        await manager.addVariable(env.id, {
          key: 'PROD_VAR',
          value: 'prod',
          targets: ['production'],
        });

        await manager.addVariable(env.id, {
          key: 'DEV_VAR',
          value: 'dev',
          targets: ['development'],
        });

        const prodEnv = await manager.exportAsEnvFile(env.id, 'production');

        expect(prodEnv).toContain('PROD_VAR=prod');
        expect(prodEnv).not.toContain('DEV_VAR');
      });
    });
  });

  describe('Factory Functions', () => {
    it('createEnvironmentManager creates manager with mock encryption', () => {
      const manager = createEnvironmentManager();

      expect(manager).toBeInstanceOf(EnvironmentManager);
    });

    it('createEnvironmentManager creates manager with real encryption', () => {
      const manager = createEnvironmentManager('my-secret-key');

      expect(manager).toBeInstanceOf(EnvironmentManager);
    });

    it('createInMemoryEnvironmentStore creates store', () => {
      const store = createInMemoryEnvironmentStore();

      expect(store).toBeInstanceOf(InMemoryEnvironmentStore);
    });
  });
});
