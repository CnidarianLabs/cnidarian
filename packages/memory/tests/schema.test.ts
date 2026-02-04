import { describe, it, expect } from 'vitest';
import {
  memories,
  sessions,
  checkpoints,
  memoryTierEnum,
  channelEnum,
} from '../src/schema.js';

describe('Memory Schema', () => {
  describe('memories table', () => {
    it('has correct columns', () => {
      const columns = Object.keys(memories);
      expect(columns).toContain('id');
      expect(columns).toContain('agentId');
      expect(columns).toContain('content');
      expect(columns).toContain('tier');
      expect(columns).toContain('embedding');
      expect(columns).toContain('metadata');
      expect(columns).toContain('createdAt');
      expect(columns).toContain('updatedAt');
    });
  });

  describe('sessions table', () => {
    it('has correct columns', () => {
      const columns = Object.keys(sessions);
      expect(columns).toContain('id');
      expect(columns).toContain('agentId');
      expect(columns).toContain('channel');
      expect(columns).toContain('userId');
      expect(columns).toContain('startedAt');
      expect(columns).toContain('endedAt');
    });
  });

  describe('checkpoints table', () => {
    it('has correct columns', () => {
      const columns = Object.keys(checkpoints);
      expect(columns).toContain('id');
      expect(columns).toContain('sessionId');
      expect(columns).toContain('stateJson');
      expect(columns).toContain('createdAt');
    });
  });

  describe('enums', () => {
    it('memoryTierEnum has correct values', () => {
      expect(memoryTierEnum.enumValues).toContain('short_term');
      expect(memoryTierEnum.enumValues).toContain('episodic');
      expect(memoryTierEnum.enumValues).toContain('semantic');
    });

    it('channelEnum has correct values', () => {
      expect(channelEnum.enumValues).toContain('telegram');
      expect(channelEnum.enumValues).toContain('discord');
      expect(channelEnum.enumValues).toContain('whatsapp');
      expect(channelEnum.enumValues).toContain('api');
    });
  });
});
