import { describe, it, expect } from 'vitest';
import { loadTemplate, listTemplates } from '../src/index.js';

describe('Templates', () => {
  describe('loadTemplate', () => {
    it('loads AGENTS.md template', async () => {
      const content = await loadTemplate('AGENTS.md');
      expect(content).toContain('CRITICAL SECURITY RULES');
      expect(content).toContain('Identity is Immutable');
    });

    it('loads SOUL.md template', async () => {
      const content = await loadTemplate('SOUL.md');
      expect(content.length).toBeGreaterThan(100);
    });

    it('loads ETHICS.md template', async () => {
      const content = await loadTemplate('ETHICS.md');
      expect(content.length).toBeGreaterThan(100);
    });

    it('throws error for non-existent template', async () => {
      await expect(loadTemplate('NONEXISTENT.md')).rejects.toThrow(
        'Template not found: NONEXISTENT.md'
      );
    });
  });

  describe('listTemplates', () => {
    it('lists all available templates', async () => {
      const templates = await listTemplates();
      expect(templates).toContain('AGENTS.md');
      expect(templates).toContain('SOUL.md');
      expect(templates).toContain('ETHICS.md');
    });

    it('only returns .md files', async () => {
      const templates = await listTemplates();
      templates.forEach((t) => {
        expect(t).toMatch(/\.md$/);
      });
    });
  });
});
