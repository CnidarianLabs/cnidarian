/**
 * US-07-004: User Interactions
 * TDD Tests - Interact with page elements
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { BrowserSessionManager, BrowserSession } from '../src/session';
import { BrowserError } from '../src/types';

describe('User Interactions', () => {
  let manager: BrowserSessionManager;
  let session: BrowserSession;

  beforeEach(async () => {
    manager = new BrowserSessionManager({ useMock: true });
    session = await manager.createSession('agent-test');
    await session.navigate('https://example.com');
  });

  afterEach(async () => {
    await manager.cleanup();
  });

  describe('click', () => {
    it('clicks on element by selector', async () => {
      const result = await session.click('button');

      expect(result.success).toBe(true);
      expect(result.elementFound).toBe(true);
    });

    it('returns failure when element not found', async () => {
      const result = await session.click('#non-existent-button-12345');

      expect(result.success).toBe(false);
      expect(result.elementFound).toBe(false);
    });

    it('supports click options', async () => {
      const result = await session.click('button', {
        clickCount: 2,
        button: 'left',
      });

      expect(result.success).toBe(true);
    });

    it('supports position option', async () => {
      const result = await session.click('button', {
        position: { x: 10, y: 10 },
      });

      expect(result.success).toBe(true);
    });

    it('throws for destroyed session', async () => {
      await manager.destroySession(session.id);

      await expect(session.click('button')).rejects.toThrow(BrowserError);
    });

    it('throws when no page loaded', async () => {
      const newSession = await manager.createSession('agent-new');

      await expect(newSession.click('button')).rejects.toThrow(BrowserError);
    });

    it('touches session on activity', async () => {
      const infoBefore = manager.getSessionInfo(session.id);
      const lastActivityBefore = infoBefore!.lastActivityAt;

      await new Promise((r) => setTimeout(r, 10));
      await session.click('button');

      const infoAfter = manager.getSessionInfo(session.id);
      expect(infoAfter!.lastActivityAt.getTime()).toBeGreaterThan(
        lastActivityBefore.getTime()
      );
    });
  });

  describe('type', () => {
    it('types text into input element', async () => {
      const result = await session.type('input', 'Hello, World!');

      expect(result.success).toBe(true);
      expect(result.elementFound).toBe(true);
    });

    it('returns failure when element not found', async () => {
      const result = await session.type('#non-existent-input', 'text');

      expect(result.success).toBe(false);
      expect(result.elementFound).toBe(false);
    });

    it('supports delay option', async () => {
      const result = await session.type('input', 'text', { delay: 10 });

      expect(result.success).toBe(true);
    });

    it('supports clear option', async () => {
      const result = await session.type('input', 'new text', { clear: true });

      expect(result.success).toBe(true);
    });

    it('throws for destroyed session', async () => {
      await manager.destroySession(session.id);

      await expect(session.type('input', 'text')).rejects.toThrow(BrowserError);
    });

    it('throws when no page loaded', async () => {
      const newSession = await manager.createSession('agent-new');

      await expect(newSession.type('input', 'text')).rejects.toThrow(
        BrowserError
      );
    });
  });

  describe('select', () => {
    it('selects option in dropdown', async () => {
      const result = await session.select('select', 'option-value');

      expect(result.success).toBe(true);
      expect(result.elementFound).toBe(true);
    });

    it('returns failure when element not found', async () => {
      const result = await session.select('#non-existent-select', 'value');

      expect(result.success).toBe(false);
      expect(result.elementFound).toBe(false);
    });

    it('supports selecting by label', async () => {
      const result = await session.select('select', 'Option Label', {
        byLabel: true,
      });

      expect(result.success).toBe(true);
    });

    it('throws for destroyed session', async () => {
      await manager.destroySession(session.id);

      await expect(session.select('select', 'value')).rejects.toThrow(
        BrowserError
      );
    });

    it('throws when no page loaded', async () => {
      const newSession = await manager.createSession('agent-new');

      await expect(newSession.select('select', 'value')).rejects.toThrow(
        BrowserError
      );
    });
  });

  describe('fill', () => {
    it('fills input with text (clears first)', async () => {
      const result = await session.fill('input', 'New Value');

      expect(result.success).toBe(true);
      expect(result.elementFound).toBe(true);
    });

    it('returns failure when element not found', async () => {
      const result = await session.fill('#non-existent-input', 'value');

      expect(result.success).toBe(false);
      expect(result.elementFound).toBe(false);
    });

    it('throws for destroyed session', async () => {
      await manager.destroySession(session.id);

      await expect(session.fill('input', 'value')).rejects.toThrow(
        BrowserError
      );
    });
  });

  describe('check', () => {
    it('checks a checkbox', async () => {
      const result = await session.check('input[type="checkbox"]');

      expect(result.success).toBe(true);
      expect(result.elementFound).toBe(true);
    });

    it('returns failure when element not found', async () => {
      const result = await session.check('#non-existent-checkbox');

      expect(result.success).toBe(false);
      expect(result.elementFound).toBe(false);
    });

    it('throws for destroyed session', async () => {
      await manager.destroySession(session.id);

      await expect(session.check('input')).rejects.toThrow(BrowserError);
    });
  });

  describe('uncheck', () => {
    it('unchecks a checkbox', async () => {
      const result = await session.uncheck('input[type="checkbox"]');

      expect(result.success).toBe(true);
      expect(result.elementFound).toBe(true);
    });

    it('returns failure when element not found', async () => {
      const result = await session.uncheck('#non-existent-checkbox');

      expect(result.success).toBe(false);
      expect(result.elementFound).toBe(false);
    });
  });

  describe('hover', () => {
    it('hovers over element', async () => {
      const result = await session.hover('button');

      expect(result.success).toBe(true);
      expect(result.elementFound).toBe(true);
    });

    it('returns failure when element not found', async () => {
      const result = await session.hover('#non-existent-element');

      expect(result.success).toBe(false);
      expect(result.elementFound).toBe(false);
    });

    it('throws for destroyed session', async () => {
      await manager.destroySession(session.id);

      await expect(session.hover('button')).rejects.toThrow(BrowserError);
    });
  });

  describe('focus', () => {
    it('focuses on element', async () => {
      const result = await session.focus('input');

      expect(result.success).toBe(true);
      expect(result.elementFound).toBe(true);
    });

    it('returns failure when element not found', async () => {
      const result = await session.focus('#non-existent-input');

      expect(result.success).toBe(false);
      expect(result.elementFound).toBe(false);
    });
  });

  describe('scroll', () => {
    it('scrolls down the page', async () => {
      const result = await session.scroll('down', 500);

      expect(result.success).toBe(true);
    });

    it('scrolls up the page', async () => {
      const result = await session.scroll('up', 500);

      expect(result.success).toBe(true);
    });

    it('scrolls to top', async () => {
      const result = await session.scrollTo('top');

      expect(result.success).toBe(true);
    });

    it('scrolls to bottom', async () => {
      const result = await session.scrollTo('bottom');

      expect(result.success).toBe(true);
    });

    it('scrolls to element', async () => {
      const result = await session.scrollToElement('h1');

      expect(result.success).toBe(true);
      expect(result.elementFound).toBe(true);
    });

    it('returns failure when element not found for scrollToElement', async () => {
      const result = await session.scrollToElement('#non-existent-element');

      expect(result.success).toBe(false);
      expect(result.elementFound).toBe(false);
    });

    it('throws for destroyed session', async () => {
      await manager.destroySession(session.id);

      await expect(session.scroll('down', 100)).rejects.toThrow(BrowserError);
    });

    it('throws when no page loaded', async () => {
      const newSession = await manager.createSession('agent-new');

      await expect(newSession.scroll('down', 100)).rejects.toThrow(BrowserError);
    });
  });

  describe('press', () => {
    it('presses a keyboard key', async () => {
      const result = await session.press('Enter');

      expect(result.success).toBe(true);
    });

    it('presses key combination', async () => {
      const result = await session.press('Control+A');

      expect(result.success).toBe(true);
    });

    it('throws for destroyed session', async () => {
      await manager.destroySession(session.id);

      await expect(session.press('Enter')).rejects.toThrow(BrowserError);
    });

    it('throws when no page loaded', async () => {
      const newSession = await manager.createSession('agent-new');

      await expect(newSession.press('Enter')).rejects.toThrow(BrowserError);
    });
  });

  describe('waitForSelector', () => {
    it('waits for element to appear', async () => {
      const result = await session.waitForSelector('h1');

      expect(result.success).toBe(true);
      expect(result.elementFound).toBe(true);
    });

    it('returns failure on timeout', async () => {
      const result = await session.waitForSelector('#non-existent-element', {
        timeout: 100,
      });

      expect(result.success).toBe(false);
      expect(result.elementFound).toBe(false);
    });

    it('throws for destroyed session', async () => {
      await manager.destroySession(session.id);

      await expect(session.waitForSelector('h1')).rejects.toThrow(BrowserError);
    });
  });
});
