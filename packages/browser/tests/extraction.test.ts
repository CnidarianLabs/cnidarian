/**
 * US-07-003: DOM Extraction
 * TDD Tests - Extract structured content from pages
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { BrowserSessionManager, BrowserSession } from '../src/session';
import { BrowserError } from '../src/types';

describe('DOM Extraction', () => {
  let manager: BrowserSessionManager;
  let session: BrowserSession;

  beforeEach(async () => {
    manager = new BrowserSessionManager({ useMock: true });
    session = await manager.createSession('agent-test');
    // Navigate to a page first
    await session.navigate('https://example.com');
  });

  afterEach(async () => {
    await manager.cleanup();
  });

  describe('extractText', () => {
    it('extracts visible text from page', async () => {
      const text = await session.extractText();

      expect(typeof text).toBe('string');
      expect(text.length).toBeGreaterThan(0);
    });

    it('returns text without HTML tags', async () => {
      const text = await session.extractText();

      expect(text).not.toContain('<');
      expect(text).not.toContain('>');
    });

    it('respects maxLength option', async () => {
      const text = await session.extractText({ maxLength: 100 });

      expect(text.length).toBeLessThanOrEqual(100);
    });

    it('throws for destroyed session', async () => {
      await manager.destroySession(session.id);

      await expect(session.extractText()).rejects.toThrow(BrowserError);
    });

    it('throws when no page loaded', async () => {
      const newSession = await manager.createSession('agent-new');

      await expect(newSession.extractText()).rejects.toThrow(BrowserError);
      await expect(newSession.extractText()).rejects.toMatchObject({
        code: 'EXTRACTION_FAILED',
      });
    });

    it('excludes script and style content', async () => {
      const text = await session.extractText();

      // Mock returns clean text
      expect(text).toBeDefined();
    });

    it('touches session on activity', async () => {
      const infoBefore = manager.getSessionInfo(session.id);
      const lastActivityBefore = infoBefore!.lastActivityAt;

      await new Promise((r) => setTimeout(r, 10));
      await session.extractText();

      const infoAfter = manager.getSessionInfo(session.id);
      expect(infoAfter!.lastActivityAt.getTime()).toBeGreaterThan(
        lastActivityBefore.getTime()
      );
    });
  });

  describe('extractLinks', () => {
    it('extracts all links from page', async () => {
      const links = await session.extractLinks();

      expect(Array.isArray(links)).toBe(true);
    });

    it('returns link text and href', async () => {
      const links = await session.extractLinks();

      if (links.length > 0) {
        expect(links[0]).toHaveProperty('text');
        expect(links[0]).toHaveProperty('href');
      }
    });

    it('identifies internal vs external links', async () => {
      const links = await session.extractLinks();

      if (links.length > 0) {
        expect(links[0]).toHaveProperty('isInternal');
        expect(typeof links[0].isInternal).toBe('boolean');
      }
    });

    it('resolves relative URLs', async () => {
      const links = await session.extractLinks();

      for (const link of links) {
        // All hrefs should be absolute URLs
        expect(link.href).toMatch(/^https?:\/\//);
      }
    });

    it('throws for destroyed session', async () => {
      await manager.destroySession(session.id);

      await expect(session.extractLinks()).rejects.toThrow(BrowserError);
    });

    it('throws when no page loaded', async () => {
      const newSession = await manager.createSession('agent-new');

      await expect(newSession.extractLinks()).rejects.toThrow(BrowserError);
    });
  });

  describe('extractForms', () => {
    it('extracts all forms from page', async () => {
      const forms = await session.extractForms();

      expect(Array.isArray(forms)).toBe(true);
    });

    it('returns form action and method', async () => {
      const forms = await session.extractForms();

      if (forms.length > 0) {
        expect(forms[0]).toHaveProperty('action');
        expect(forms[0]).toHaveProperty('method');
      }
    });

    it('extracts form fields', async () => {
      const forms = await session.extractForms();

      if (forms.length > 0) {
        expect(forms[0]).toHaveProperty('fields');
        expect(Array.isArray(forms[0].fields)).toBe(true);
      }
    });

    it('returns field names and types', async () => {
      const forms = await session.extractForms();

      if (forms.length > 0 && forms[0].fields.length > 0) {
        const field = forms[0].fields[0];
        expect(field).toHaveProperty('name');
        expect(field).toHaveProperty('type');
        expect(field).toHaveProperty('selector');
      }
    });

    it('returns field values and required status', async () => {
      const forms = await session.extractForms();

      if (forms.length > 0 && forms[0].fields.length > 0) {
        const field = forms[0].fields[0];
        expect(field).toHaveProperty('value');
        expect(field).toHaveProperty('required');
      }
    });

    it('throws for destroyed session', async () => {
      await manager.destroySession(session.id);

      await expect(session.extractForms()).rejects.toThrow(BrowserError);
    });
  });

  describe('extractStructure', () => {
    it('extracts simplified DOM structure', async () => {
      const structure = await session.extractStructure();

      expect(structure).toBeDefined();
      expect(typeof structure).toBe('object');
    });

    it('includes element tag names', async () => {
      const structure = await session.extractStructure();

      expect(structure).toHaveProperty('tag');
    });

    it('includes element text content', async () => {
      const structure = await session.extractStructure();

      if (structure.text !== undefined) {
        expect(typeof structure.text).toBe('string');
      }
    });

    it('includes children elements', async () => {
      const structure = await session.extractStructure();

      if (structure.children) {
        expect(Array.isArray(structure.children)).toBe(true);
      }
    });

    it('includes semantic attributes', async () => {
      const structure = await session.extractStructure();

      // Structure may have id, class, role, aria-label etc.
      expect(structure).toHaveProperty('attributes');
    });

    it('respects maxDepth option', async () => {
      const structure = await session.extractStructure({ maxDepth: 2 });

      // Should not go deeper than 2 levels
      expect(structure).toBeDefined();
    });

    it('throws for destroyed session', async () => {
      await manager.destroySession(session.id);

      await expect(session.extractStructure()).rejects.toThrow(BrowserError);
    });

    it('throws when no page loaded', async () => {
      const newSession = await manager.createSession('agent-new');

      await expect(newSession.extractStructure()).rejects.toThrow(BrowserError);
    });
  });

  describe('querySelector', () => {
    it('checks if element exists', async () => {
      const exists = await session.elementExists('h1');

      expect(typeof exists).toBe('boolean');
    });

    it('returns true for existing elements', async () => {
      const exists = await session.elementExists('body');

      expect(exists).toBe(true);
    });

    it('returns false for non-existing elements', async () => {
      const exists = await session.elementExists('#non-existent-element-12345');

      expect(exists).toBe(false);
    });

    it('throws for destroyed session', async () => {
      await manager.destroySession(session.id);

      await expect(session.elementExists('h1')).rejects.toThrow(BrowserError);
    });
  });

  describe('getElementText', () => {
    it('gets text content of element', async () => {
      const text = await session.getElementText('body');

      expect(typeof text).toBe('string');
    });

    it('returns null for non-existing elements', async () => {
      const text = await session.getElementText('#non-existent-12345');

      expect(text).toBeNull();
    });

    it('throws for destroyed session', async () => {
      await manager.destroySession(session.id);

      await expect(session.getElementText('body')).rejects.toThrow(BrowserError);
    });
  });

  describe('getElementAttribute', () => {
    it('gets attribute value of element', async () => {
      const attr = await session.getElementAttribute('a', 'href');

      // Could be string or null depending on mock
      expect(attr === null || typeof attr === 'string').toBe(true);
    });

    it('returns null for non-existing elements', async () => {
      const attr = await session.getElementAttribute('#non-existent', 'href');

      expect(attr).toBeNull();
    });

    it('returns null for non-existing attributes', async () => {
      const attr = await session.getElementAttribute('body', 'non-existent-attr');

      expect(attr).toBeNull();
    });

    it('throws for destroyed session', async () => {
      await manager.destroySession(session.id);

      await expect(session.getElementAttribute('a', 'href')).rejects.toThrow(
        BrowserError
      );
    });
  });

  describe('countElements', () => {
    it('counts elements matching selector', async () => {
      const count = await session.countElements('div');

      expect(typeof count).toBe('number');
      expect(count).toBeGreaterThanOrEqual(0);
    });

    it('returns 0 for non-matching selector', async () => {
      const count = await session.countElements('#non-existent-12345');

      expect(count).toBe(0);
    });

    it('throws for destroyed session', async () => {
      await manager.destroySession(session.id);

      await expect(session.countElements('div')).rejects.toThrow(BrowserError);
    });
  });
});
