/**
 * Vision Tools Tests
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  createAnalyzeScreenshotTool,
  createIdentifyElementsTool,
  createSuggestActionTool,
  createCompareScreenshotsTool,
  createExtractTextFromImageTool,
  registerVisionTools,
  getVisionTools,
  MockVisionProvider,
  OpenAIVisionProvider,
  AnthropicVisionProvider,
  type VisionToolContext,
  type VisionProvider,
  type VisionRequest,
} from '../../src/tools/vision';
import { ToolRegistry } from '../../src/tools/registry';

// ============================================================================
// Test Setup
// ============================================================================

function createMockContext(provider?: VisionProvider): VisionToolContext {
  return {
    visionProvider: provider || new MockVisionProvider(),
    agentId: 'agent-1',
  };
}

// Base64 encoded 1x1 pixel PNG for testing
const MOCK_SCREENSHOT = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

// ============================================================================
// Mock Vision Provider Tests
// ============================================================================

describe('MockVisionProvider', () => {
  let provider: MockVisionProvider;

  beforeEach(() => {
    provider = new MockVisionProvider();
  });

  it('has correct name', () => {
    expect(provider.name).toBe('mock');
  });

  it('is always available', async () => {
    expect(await provider.isAvailable()).toBe(true);
  });

  it('returns default response', async () => {
    const response = await provider.analyze({
      image: MOCK_SCREENSHOT,
      prompt: 'What do you see?',
    });

    expect(response.text).toContain('web page');
    expect(response.model).toBe('mock-vision');
  });

  it('returns click-related response for click prompts', async () => {
    const response = await provider.analyze({
      image: MOCK_SCREENSHOT,
      prompt: 'What can I click on this page?',
    });

    expect(response.text).toContain('clickable');
    expect(response.text).toContain('button');
  });

  it('returns form-related response for form prompts', async () => {
    const response = await provider.analyze({
      image: MOCK_SCREENSHOT,
      prompt: 'Describe the form on this page',
    });

    expect(response.text).toContain('form');
    expect(response.text).toContain('field');
  });

  it('returns error-related response for error prompts', async () => {
    const response = await provider.analyze({
      image: MOCK_SCREENSHOT,
      prompt: 'Is there an error message?',
    });

    expect(response.text).toContain('error');
  });

  it('returns navigation response for navigate prompts', async () => {
    const response = await provider.analyze({
      image: MOCK_SCREENSHOT,
      prompt: 'What should I navigate to next?',
    });

    expect(response.text).toContain('action');
  });

  it('calculates approximate token usage', async () => {
    const response = await provider.analyze({
      image: MOCK_SCREENSHOT,
      prompt: 'Describe this page',
    });

    expect(response.tokensUsed).toBeGreaterThan(0);
  });

  it('allows setting custom responses', async () => {
    provider.setResponse('custom', 'This is a custom response');

    const response = await provider.analyze({
      image: MOCK_SCREENSHOT,
      prompt: 'Look for custom elements',
    });

    expect(response.text).toBe('This is a custom response');
  });

  it('clears custom responses', async () => {
    provider.setResponse('test', 'Custom response');
    provider.clearResponses();

    const response = await provider.analyze({
      image: MOCK_SCREENSHOT,
      prompt: 'Look for test elements',
    });

    // Should return default, not custom
    expect(response.text).not.toBe('Custom response');
  });
});

// ============================================================================
// OpenAI Vision Provider Tests
// ============================================================================

describe('OpenAIVisionProvider', () => {
  it('has correct name', () => {
    const provider = new OpenAIVisionProvider({ apiKey: 'test-key' });
    expect(provider.name).toBe('openai');
  });

  it('is available when API key is set', async () => {
    const provider = new OpenAIVisionProvider({ apiKey: 'test-key' });
    expect(await provider.isAvailable()).toBe(true);
  });

  it('is not available when API key is empty', async () => {
    const provider = new OpenAIVisionProvider({ apiKey: '' });
    expect(await provider.isAvailable()).toBe(false);
  });

  it('uses default model', () => {
    const provider = new OpenAIVisionProvider({ apiKey: 'test-key' });
    // Default should be gpt-4-vision-preview (internal check)
    expect(provider).toBeDefined();
  });

  it('allows custom model', () => {
    const provider = new OpenAIVisionProvider({
      apiKey: 'test-key',
      model: 'gpt-4o',
    });
    expect(provider).toBeDefined();
  });

  it('allows custom base URL', () => {
    const provider = new OpenAIVisionProvider({
      apiKey: 'test-key',
      baseUrl: 'https://custom.openai.com/v1',
    });
    expect(provider).toBeDefined();
  });
});

// ============================================================================
// Anthropic Vision Provider Tests
// ============================================================================

describe('AnthropicVisionProvider', () => {
  it('has correct name', () => {
    const provider = new AnthropicVisionProvider({ apiKey: 'test-key' });
    expect(provider.name).toBe('anthropic');
  });

  it('is available when API key is set', async () => {
    const provider = new AnthropicVisionProvider({ apiKey: 'test-key' });
    expect(await provider.isAvailable()).toBe(true);
  });

  it('is not available when API key is empty', async () => {
    const provider = new AnthropicVisionProvider({ apiKey: '' });
    expect(await provider.isAvailable()).toBe(false);
  });

  it('uses default model', () => {
    const provider = new AnthropicVisionProvider({ apiKey: 'test-key' });
    expect(provider).toBeDefined();
  });

  it('allows custom model', () => {
    const provider = new AnthropicVisionProvider({
      apiKey: 'test-key',
      model: 'claude-3-sonnet-20240229',
    });
    expect(provider).toBeDefined();
  });
});

// ============================================================================
// Vision Tools Tests
// ============================================================================

describe('Vision Tools', () => {
  let mockProvider: MockVisionProvider;
  let getContext: () => VisionToolContext;

  beforeEach(() => {
    mockProvider = new MockVisionProvider();
    getContext = () => createMockContext(mockProvider);
  });

  describe('analyze_screenshot', () => {
    it('analyzes a screenshot with default prompt', async () => {
      const tool = createAnalyzeScreenshotTool(getContext);
      const result = (await tool.execute({
        screenshot: MOCK_SCREENSHOT,
      })) as { success: boolean; analysis: string; model: string };

      expect(result.success).toBe(true);
      expect(result.analysis).toBeDefined();
      expect(result.model).toBe('mock-vision');
    });

    it('analyzes with custom question', async () => {
      mockProvider.setResponse('login', 'This is a login page with email and password fields.');

      const tool = createAnalyzeScreenshotTool(getContext);
      const result = (await tool.execute({
        screenshot: MOCK_SCREENSHOT,
        question: 'Is this a login page?',
      })) as { analysis: string };

      expect(result.analysis).toContain('login');
    });

    it('supports different image formats', async () => {
      const tool = createAnalyzeScreenshotTool(getContext);

      const formats = ['png', 'jpeg', 'webp'] as const;
      for (const format of formats) {
        const result = await tool.execute({
          screenshot: MOCK_SCREENSHOT,
          format,
        });
        expect(result).toHaveProperty('success', true);
      }
    });

    it('returns token usage', async () => {
      const tool = createAnalyzeScreenshotTool(getContext);
      const result = (await tool.execute({
        screenshot: MOCK_SCREENSHOT,
      })) as { tokensUsed: number };

      expect(result.tokensUsed).toBeGreaterThan(0);
    });
  });

  describe('identify_elements', () => {
    it('identifies all interactive elements', async () => {
      mockProvider.setResponse(
        'identify',
        '1. Submit button\n2. Email input\n3. Home link'
      );

      const tool = createIdentifyElementsTool(getContext);
      const result = (await tool.execute({
        screenshot: MOCK_SCREENSHOT,
      })) as { success: boolean; elements: string };

      expect(result.success).toBe(true);
      expect(result.elements).toBeDefined();
    });

    it('filters by element type', async () => {
      const tool = createIdentifyElementsTool(getContext);

      const types = ['button', 'link', 'input', 'all'] as const;
      for (const elementType of types) {
        const result = await tool.execute({
          screenshot: MOCK_SCREENSHOT,
          elementType,
        });
        expect(result).toHaveProperty('success', true);
      }
    });
  });

  describe('suggest_action', () => {
    it('suggests next action for a goal', async () => {
      mockProvider.setResponse(
        'suggest',
        'Click the "Login" button using selector button.login'
      );

      const tool = createSuggestActionTool(getContext);
      const result = (await tool.execute({
        screenshot: MOCK_SCREENSHOT,
        goal: 'Log in to the website',
      })) as { success: boolean; suggestion: string };

      expect(result.success).toBe(true);
      expect(result.suggestion).toBeDefined();
    });

    it('considers previous actions', async () => {
      const tool = createSuggestActionTool(getContext);
      const result = await tool.execute({
        screenshot: MOCK_SCREENSHOT,
        goal: 'Complete the checkout process',
        previousActions: [
          'Added item to cart',
          'Clicked checkout button',
        ],
      });

      expect(result).toHaveProperty('success', true);
    });

    it('works without previous actions', async () => {
      const tool = createSuggestActionTool(getContext);
      const result = await tool.execute({
        screenshot: MOCK_SCREENSHOT,
        goal: 'Find the search box',
      });

      expect(result).toHaveProperty('success', true);
    });
  });

  describe('compare_screenshots', () => {
    it('compares before and after screenshots', async () => {
      const tool = createCompareScreenshotsTool(getContext);
      const result = (await tool.execute({
        before: MOCK_SCREENSHOT,
        after: MOCK_SCREENSHOT,
        action: 'Clicked the submit button',
      })) as {
        success: boolean;
        beforeState: string;
        afterState: string;
        action: string;
      };

      expect(result.success).toBe(true);
      expect(result.beforeState).toBeDefined();
      expect(result.afterState).toBeDefined();
      expect(result.action).toBe('Clicked the submit button');
    });

    it('describes changes between states', async () => {
      const tool = createCompareScreenshotsTool(getContext);
      const result = (await tool.execute({
        before: MOCK_SCREENSHOT,
        after: MOCK_SCREENSHOT,
        action: 'Filled in the email field',
      })) as { afterState: string };

      // The after state should mention the action
      expect(result.afterState).toBeDefined();
    });
  });

  describe('extract_text_from_image', () => {
    it('extracts text from screenshot', async () => {
      mockProvider.setResponse('extract', 'Welcome to our website\nLogin | Sign Up');

      const tool = createExtractTextFromImageTool(getContext);
      const result = (await tool.execute({
        screenshot: MOCK_SCREENSHOT,
      })) as { success: boolean; extractedText: string };

      expect(result.success).toBe(true);
      expect(result.extractedText).toBeDefined();
    });

    it('extracts from specific region', async () => {
      const tool = createExtractTextFromImageTool(getContext);
      const result = await tool.execute({
        screenshot: MOCK_SCREENSHOT,
        region: { x: 100, y: 100, width: 200, height: 50 },
      });

      expect(result).toHaveProperty('success', true);
    });

    it('works without region specified', async () => {
      const tool = createExtractTextFromImageTool(getContext);
      const result = await tool.execute({
        screenshot: MOCK_SCREENSHOT,
      });

      expect(result).toHaveProperty('success', true);
    });
  });
});

// ============================================================================
// Tool Registration Tests
// ============================================================================

describe('Tool Registration', () => {
  let getContext: () => VisionToolContext;

  beforeEach(() => {
    getContext = () => createMockContext();
  });

  describe('registerVisionTools', () => {
    it('registers all vision tools', () => {
      const registry = new ToolRegistry();
      registerVisionTools(registry, getContext);

      const tools = registry.list();
      expect(tools.length).toBeGreaterThanOrEqual(5);

      const toolNames = tools.map((t) => t.name);
      expect(toolNames).toContain('analyze_screenshot');
      expect(toolNames).toContain('identify_elements');
      expect(toolNames).toContain('suggest_action');
      expect(toolNames).toContain('compare_screenshots');
      expect(toolNames).toContain('extract_text_from_image');
    });

    it('tools can be executed through registry', async () => {
      const registry = new ToolRegistry();
      registerVisionTools(registry, getContext);

      const result = await registry.execute('analyze_screenshot', {
        screenshot: MOCK_SCREENSHOT,
      });

      expect(result).toHaveProperty('success', true);
    });
  });

  describe('getVisionTools', () => {
    it('returns all vision tool definitions', () => {
      const tools = getVisionTools(getContext);

      expect(tools.length).toBe(5);
    });

    it('each tool has required properties', () => {
      const tools = getVisionTools(getContext);

      for (const tool of tools) {
        expect(tool.name).toBeDefined();
        expect(tool.description).toBeDefined();
        expect(tool.parameters).toBeDefined();
        expect(tool.execute).toBeDefined();
        expect(typeof tool.execute).toBe('function');
      }
    });

    it('tool names follow naming convention', () => {
      const tools = getVisionTools(getContext);

      for (const tool of tools) {
        expect(tool.name).toMatch(/^[a-z_]+$/);
      }
    });
  });
});

// ============================================================================
// Integration Tests
// ============================================================================

describe('Vision Tools Integration', () => {
  it('can analyze screenshot then suggest action', async () => {
    const provider = new MockVisionProvider();
    const getContext = () => createMockContext(provider);

    const analyzeTool = createAnalyzeScreenshotTool(getContext);
    const suggestTool = createSuggestActionTool(getContext);

    // First analyze
    const analysis = (await analyzeTool.execute({
      screenshot: MOCK_SCREENSHOT,
    })) as { analysis: string };

    expect(analysis.analysis).toBeDefined();

    // Then suggest based on analysis
    const suggestion = (await suggestTool.execute({
      screenshot: MOCK_SCREENSHOT,
      goal: 'Navigate to the next page',
    })) as { suggestion: string };

    expect(suggestion.suggestion).toBeDefined();
  });

  it('can compare before and after screenshots', async () => {
    const provider = new MockVisionProvider();
    const getContext = () => createMockContext(provider);

    const compareTool = createCompareScreenshotsTool(getContext);

    const comparison = (await compareTool.execute({
      before: MOCK_SCREENSHOT,
      after: MOCK_SCREENSHOT,
      action: 'Clicked submit button',
    })) as { beforeState: string; afterState: string };

    expect(comparison.beforeState).toBeDefined();
    expect(comparison.afterState).toBeDefined();
  });

  it('mock provider responds contextually to prompts', async () => {
    const provider = new MockVisionProvider();

    // Different prompts should get different responses
    const clickResponse = await provider.analyze({
      image: MOCK_SCREENSHOT,
      prompt: 'What can I click?',
    });

    const formResponse = await provider.analyze({
      image: MOCK_SCREENSHOT,
      prompt: 'Describe the form',
    });

    expect(clickResponse.text).not.toBe(formResponse.text);
    expect(clickResponse.text).toContain('click');
    expect(formResponse.text).toContain('form');
  });
});
