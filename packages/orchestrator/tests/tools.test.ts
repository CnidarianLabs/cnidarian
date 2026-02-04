/**
 * Tool Registry Tests
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { z } from 'zod';
import {
  ToolRegistry,
  calculatorTool,
  currentTimeTool,
} from '../src/tools/registry.js';

describe('ToolRegistry', () => {
  let registry: ToolRegistry;

  beforeEach(() => {
    registry = new ToolRegistry();
  });

  describe('register', () => {
    it('registers a tool', () => {
      registry.register(calculatorTool);

      expect(registry.has('calculator')).toBe(true);
    });

    it('throws on duplicate registration', () => {
      registry.register(calculatorTool);

      expect(() => registry.register(calculatorTool)).toThrow(
        'Tool already registered: calculator'
      );
    });
  });

  describe('unregister', () => {
    it('removes a registered tool', () => {
      registry.register(calculatorTool);
      const removed = registry.unregister('calculator');

      expect(removed).toBe(true);
      expect(registry.has('calculator')).toBe(false);
    });

    it('returns false for non-existent tool', () => {
      const removed = registry.unregister('nonexistent');

      expect(removed).toBe(false);
    });
  });

  describe('get', () => {
    it('returns registered tool', () => {
      registry.register(calculatorTool);
      const tool = registry.get('calculator');

      expect(tool).toBeDefined();
      expect(tool?.name).toBe('calculator');
    });

    it('returns undefined for disabled tool', () => {
      registry.register(calculatorTool);
      registry.setEnabled('calculator', false);

      expect(registry.get('calculator')).toBeUndefined();
    });

    it('returns undefined for non-existent tool', () => {
      expect(registry.get('nonexistent')).toBeUndefined();
    });
  });

  describe('list', () => {
    it('returns all enabled tools', () => {
      registry.register(calculatorTool);
      registry.register(currentTimeTool);

      const tools = registry.list();

      expect(tools).toHaveLength(2);
    });

    it('excludes disabled tools', () => {
      registry.register(calculatorTool);
      registry.register(currentTimeTool);
      registry.setEnabled('calculator', false);

      const tools = registry.list();

      expect(tools).toHaveLength(1);
      expect(tools[0].name).toBe('current_time');
    });
  });

  describe('execute', () => {
    it('executes calculator tool', async () => {
      registry.register(calculatorTool);

      const result = await registry.execute('calculator', {
        expression: '2 + 2',
      });

      expect(result).toBe(4);
    });

    it('executes current_time tool', async () => {
      registry.register(currentTimeTool);

      const result = await registry.execute('current_time', {});

      expect(typeof result).toBe('string');
    });

    it('throws for non-existent tool', async () => {
      await expect(
        registry.execute('nonexistent', {})
      ).rejects.toThrow('Tool not found or disabled');
    });

    it('throws for disabled tool', async () => {
      registry.register(calculatorTool);
      registry.setEnabled('calculator', false);

      await expect(
        registry.execute('calculator', { expression: '1 + 1' })
      ).rejects.toThrow('Tool not found or disabled');
    });

    it('validates arguments', async () => {
      registry.register(calculatorTool);

      await expect(
        registry.execute('calculator', { invalid: 'arg' })
      ).rejects.toThrow();
    });
  });

  describe('getSchemas', () => {
    it('returns JSON schemas for tools', () => {
      registry.register(calculatorTool);
      registry.register(currentTimeTool);

      const schemas = registry.getSchemas();

      expect(schemas).toHaveLength(2);
      expect(schemas[0].name).toBe('calculator');
      expect(schemas[0].parameters).toHaveProperty('type', 'object');
    });
  });

  describe('getApprovalRequired', () => {
    it('returns tools requiring approval', () => {
      registry.register({
        name: 'dangerous',
        description: 'A dangerous tool',
        parameters: z.object({}),
        execute: async () => 'done',
        requiresApproval: true,
      });
      registry.register(calculatorTool);

      const approval = registry.getApprovalRequired();

      expect(approval).toEqual(['dangerous']);
    });
  });

  describe('clear', () => {
    it('removes all tools', () => {
      registry.register(calculatorTool);
      registry.register(currentTimeTool);
      registry.clear();

      expect(registry.list()).toHaveLength(0);
    });
  });
});

describe('Built-in Tools', () => {
  describe('calculator', () => {
    it('evaluates basic expressions', async () => {
      expect(await calculatorTool.execute({ expression: '1 + 1' })).toBe(2);
      expect(await calculatorTool.execute({ expression: '10 * 5' })).toBe(50);
      expect(await calculatorTool.execute({ expression: '(2 + 3) * 4' })).toBe(20);
    });

    it('rejects invalid expressions', async () => {
      await expect(
        calculatorTool.execute({ expression: 'console.log("hack")' })
      ).rejects.toThrow();
    });
  });

  describe('current_time', () => {
    it('returns current time', async () => {
      const result = await currentTimeTool.execute({});
      expect(typeof result).toBe('string');
    });

    it('accepts timezone', async () => {
      const result = await currentTimeTool.execute({
        timezone: 'America/New_York',
      });
      expect(typeof result).toBe('string');
    });
  });
});
