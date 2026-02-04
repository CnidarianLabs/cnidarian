/**
 * Vision Tools
 *
 * Tools for analyzing screenshots and images using vision models.
 * Supports multiple providers (OpenAI GPT-4V, Anthropic Claude).
 */

import { z } from 'zod';
import type { ToolDefinition } from './registry';

// ============================================================================
// Types
// ============================================================================

/**
 * Vision model provider interface
 */
export interface VisionProvider {
  name: string;
  analyze(request: VisionRequest): Promise<VisionResponse>;
  isAvailable(): Promise<boolean>;
}

export interface VisionRequest {
  /** Base64 encoded image data */
  image: string;
  /** Image format (png, jpeg, etc.) */
  format?: string;
  /** Analysis prompt or question */
  prompt: string;
  /** Maximum tokens for response */
  maxTokens?: number;
}

export interface VisionResponse {
  /** Analysis text response */
  text: string;
  /** Model used for analysis */
  model?: string;
  /** Tokens used */
  tokensUsed?: number;
  /** Provider-specific metadata */
  metadata?: Record<string, unknown>;
}

/**
 * Structured analysis result for web pages
 */
export interface PageAnalysis {
  /** General description of what's visible */
  description: string;
  /** Interactive elements found */
  interactiveElements: InteractiveElement[];
  /** Suggested next action */
  suggestedAction?: SuggestedAction;
  /** Any errors or issues detected */
  issues?: string[];
}

export interface InteractiveElement {
  type: 'button' | 'link' | 'input' | 'select' | 'checkbox' | 'other';
  text: string;
  description: string;
  /** Suggested CSS selector if identifiable */
  selector?: string;
  /** Position on page (if detectable) */
  position?: { x: number; y: number };
}

export interface SuggestedAction {
  type: 'click' | 'type' | 'scroll' | 'navigate' | 'wait';
  target?: string;
  value?: string;
  reason: string;
}

// ============================================================================
// Vision Context
// ============================================================================

export interface VisionToolContext {
  visionProvider: VisionProvider;
  agentId: string;
}

// ============================================================================
// Mock Vision Provider
// ============================================================================

/**
 * Mock vision provider for testing
 */
export class MockVisionProvider implements VisionProvider {
  name = 'mock';

  private responses: Map<string, string> = new Map();
  private defaultResponse = 'This appears to be a web page with various interactive elements.';

  async analyze(request: VisionRequest): Promise<VisionResponse> {
    // Check for preset responses based on prompt keywords
    for (const [keyword, response] of this.responses) {
      if (request.prompt.toLowerCase().includes(keyword.toLowerCase())) {
        return { text: response, model: 'mock-vision' };
      }
    }

    // Generate a contextual mock response based on prompt
    let responseText = this.defaultResponse;

    if (request.prompt.toLowerCase().includes('click')) {
      responseText = `I can see several clickable elements on this page:
1. A "Submit" button in the center
2. Navigation links at the top
3. A "Learn More" link below the main content

Suggested action: Click the "Submit" button using selector 'button[type="submit"]'`;
    } else if (request.prompt.toLowerCase().includes('form')) {
      responseText = `I can see a form on this page with the following fields:
1. Email input field (required)
2. Password input field (required)
3. "Remember me" checkbox
4. Submit button

The form appears to be a login form.`;
    } else if (request.prompt.toLowerCase().includes('error')) {
      responseText = `I can see an error message on the page:
"Invalid credentials. Please try again."

The error is displayed in red text near the top of the form.`;
    } else if (request.prompt.toLowerCase().includes('navigate') || request.prompt.toLowerCase().includes('next')) {
      responseText = `Based on what I see, the next logical action would be to:
1. Look for a "Continue" or "Next" button
2. Or navigate to one of the menu items at the top

I can see a "Next Step" button at the bottom of the page.`;
    }

    return {
      text: responseText,
      model: 'mock-vision',
      tokensUsed: responseText.split(' ').length * 2,
    };
  }

  async isAvailable(): Promise<boolean> {
    return true;
  }

  /**
   * Set a custom response for a specific prompt keyword
   */
  setResponse(keyword: string, response: string): void {
    this.responses.set(keyword, response);
  }

  /**
   * Clear all custom responses
   */
  clearResponses(): void {
    this.responses.clear();
  }
}

// ============================================================================
// OpenAI Vision Provider
// ============================================================================

export interface OpenAIVisionConfig {
  apiKey: string;
  model?: string;
  baseUrl?: string;
}

/**
 * OpenAI GPT-4 Vision provider
 */
export class OpenAIVisionProvider implements VisionProvider {
  name = 'openai';
  private config: OpenAIVisionConfig;

  constructor(config: OpenAIVisionConfig) {
    this.config = {
      model: 'gpt-4-vision-preview',
      baseUrl: 'https://api.openai.com/v1',
      ...config,
    };
  }

  async analyze(request: VisionRequest): Promise<VisionResponse> {
    const response = await fetch(`${this.config.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.config.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: this.config.model,
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'text',
                text: request.prompt,
              },
              {
                type: 'image_url',
                image_url: {
                  url: `data:image/${request.format || 'png'};base64,${request.image}`,
                },
              },
            ],
          },
        ],
        max_tokens: request.maxTokens || 1000,
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`OpenAI API error: ${response.status} ${error}`);
    }

    const data = await response.json();
    const message = data.choices?.[0]?.message;

    return {
      text: message?.content || '',
      model: this.config.model,
      tokensUsed: data.usage?.total_tokens,
      metadata: {
        finishReason: data.choices?.[0]?.finish_reason,
      },
    };
  }

  async isAvailable(): Promise<boolean> {
    return Boolean(this.config.apiKey);
  }
}

// ============================================================================
// Anthropic Vision Provider
// ============================================================================

export interface AnthropicVisionConfig {
  apiKey: string;
  model?: string;
  baseUrl?: string;
}

/**
 * Anthropic Claude Vision provider
 */
export class AnthropicVisionProvider implements VisionProvider {
  name = 'anthropic';
  private config: AnthropicVisionConfig;

  constructor(config: AnthropicVisionConfig) {
    this.config = {
      model: 'claude-3-opus-20240229',
      baseUrl: 'https://api.anthropic.com/v1',
      ...config,
    };
  }

  async analyze(request: VisionRequest): Promise<VisionResponse> {
    const response = await fetch(`${this.config.baseUrl}/messages`, {
      method: 'POST',
      headers: {
        'x-api-key': this.config.apiKey,
        'anthropic-version': '2023-06-01',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: this.config.model,
        max_tokens: request.maxTokens || 1000,
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'image',
                source: {
                  type: 'base64',
                  media_type: `image/${request.format || 'png'}`,
                  data: request.image,
                },
              },
              {
                type: 'text',
                text: request.prompt,
              },
            ],
          },
        ],
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Anthropic API error: ${response.status} ${error}`);
    }

    const data = await response.json();
    const content = data.content?.find((c: { type: string }) => c.type === 'text');

    return {
      text: content?.text || '',
      model: this.config.model,
      tokensUsed: data.usage?.input_tokens + data.usage?.output_tokens,
      metadata: {
        stopReason: data.stop_reason,
      },
    };
  }

  async isAvailable(): Promise<boolean> {
    return Boolean(this.config.apiKey);
  }
}

// ============================================================================
// Tool Schemas
// ============================================================================

const analyzeScreenshotSchema = z.object({
  screenshot: z.string().describe('Base64 encoded screenshot image'),
  question: z
    .string()
    .optional()
    .describe('Specific question about the screenshot'),
  format: z
    .enum(['png', 'jpeg', 'webp'])
    .optional()
    .default('png')
    .describe('Image format'),
});

const identifyElementsSchema = z.object({
  screenshot: z.string().describe('Base64 encoded screenshot image'),
  elementType: z
    .enum(['button', 'link', 'input', 'all'])
    .optional()
    .default('all')
    .describe('Type of elements to identify'),
});

const suggestActionSchema = z.object({
  screenshot: z.string().describe('Base64 encoded screenshot image'),
  goal: z.string().describe('What you want to accomplish'),
  previousActions: z
    .array(z.string())
    .optional()
    .describe('Actions already taken'),
});

const compareScreenshotsSchema = z.object({
  before: z.string().describe('Base64 encoded screenshot before action'),
  after: z.string().describe('Base64 encoded screenshot after action'),
  action: z.string().describe('Action that was performed'),
});

const extractTextFromImageSchema = z.object({
  screenshot: z.string().describe('Base64 encoded screenshot image'),
  region: z
    .object({
      x: z.number(),
      y: z.number(),
      width: z.number(),
      height: z.number(),
    })
    .optional()
    .describe('Region to extract text from'),
});

// ============================================================================
// Tool Definitions
// ============================================================================

/**
 * Analyze a screenshot and describe what's visible
 */
export function createAnalyzeScreenshotTool(
  getContext: () => VisionToolContext
): ToolDefinition<typeof analyzeScreenshotSchema> {
  return {
    name: 'analyze_screenshot',
    description:
      'Analyze a screenshot using vision AI. Describes what is visible on the page and identifies interactive elements.',
    parameters: analyzeScreenshotSchema,
    execute: async (args) => {
      const context = getContext();

      const prompt =
        args.question ||
        `Analyze this web page screenshot. Describe:
1. What type of page this is (login, form, article, etc.)
2. The main content or purpose
3. Interactive elements (buttons, links, inputs)
4. Any visible errors or notifications
5. What action might be useful next`;

      const response = await context.visionProvider.analyze({
        image: args.screenshot,
        format: args.format,
        prompt,
      });

      return {
        success: true,
        analysis: response.text,
        model: response.model,
        tokensUsed: response.tokensUsed,
      };
    },
  };
}

/**
 * Identify interactive elements on a page
 */
export function createIdentifyElementsTool(
  getContext: () => VisionToolContext
): ToolDefinition<typeof identifyElementsSchema> {
  return {
    name: 'identify_elements',
    description:
      'Identify interactive elements (buttons, links, inputs) on a screenshot.',
    parameters: identifyElementsSchema,
    execute: async (args) => {
      const context = getContext();

      const elementTypeText =
        args.elementType === 'all'
          ? 'all interactive elements (buttons, links, inputs, selects)'
          : `${args.elementType} elements`;

      const prompt = `Look at this web page screenshot and identify ${elementTypeText}.

For each element, provide:
1. Type (button, link, input, select, checkbox)
2. Visible text or label
3. Brief description of what it does
4. Suggested CSS selector if you can determine it

Format as a numbered list.`;

      const response = await context.visionProvider.analyze({
        image: args.screenshot,
        prompt,
      });

      return {
        success: true,
        elements: response.text,
        model: response.model,
      };
    },
  };
}

/**
 * Suggest what action to take next
 */
export function createSuggestActionTool(
  getContext: () => VisionToolContext
): ToolDefinition<typeof suggestActionSchema> {
  return {
    name: 'suggest_action',
    description:
      'Analyze a screenshot and suggest the best next action to achieve a goal.',
    parameters: suggestActionSchema,
    execute: async (args) => {
      const context = getContext();

      const previousActionsText =
        args.previousActions && args.previousActions.length > 0
          ? `\n\nActions already taken:\n${args.previousActions.map((a, i) => `${i + 1}. ${a}`).join('\n')}`
          : '';

      const prompt = `Look at this web page screenshot.

Goal: ${args.goal}${previousActionsText}

Based on what you see, suggest the single best next action to achieve the goal.

Respond with:
1. Action type (click, type, scroll, navigate, wait)
2. Target element (describe it and suggest a selector)
3. Value to enter (if typing)
4. Why this action helps achieve the goal`;

      const response = await context.visionProvider.analyze({
        image: args.screenshot,
        prompt,
      });

      return {
        success: true,
        suggestion: response.text,
        model: response.model,
      };
    },
  };
}

/**
 * Compare two screenshots to verify an action worked
 */
export function createCompareScreenshotsTool(
  getContext: () => VisionToolContext
): ToolDefinition<typeof compareScreenshotsSchema> {
  return {
    name: 'compare_screenshots',
    description:
      'Compare before and after screenshots to verify if an action had the expected effect.',
    parameters: compareScreenshotsSchema,
    execute: async (args) => {
      const context = getContext();

      // For comparison, we'll analyze each screenshot and then compare
      // Note: Some providers support multi-image, but we'll do sequential for compatibility
      const beforePrompt = `Describe the key elements and state of this web page screenshot. Note any forms, buttons, text content, and the overall page state.`;

      const afterPrompt = `This is a screenshot taken after performing the action: "${args.action}"

Compared to the previous state, describe:
1. What changed on the page
2. Whether the action appears to have succeeded
3. Any new elements, messages, or errors that appeared
4. What state the page is now in`;

      const beforeResponse = await context.visionProvider.analyze({
        image: args.before,
        prompt: beforePrompt,
      });

      const afterResponse = await context.visionProvider.analyze({
        image: args.after,
        prompt: afterPrompt,
      });

      return {
        success: true,
        beforeState: beforeResponse.text,
        afterState: afterResponse.text,
        action: args.action,
        model: afterResponse.model,
      };
    },
  };
}

/**
 * Extract visible text from a screenshot region
 */
export function createExtractTextFromImageTool(
  getContext: () => VisionToolContext
): ToolDefinition<typeof extractTextFromImageSchema> {
  return {
    name: 'extract_text_from_image',
    description:
      'Extract visible text from a screenshot using OCR-like vision analysis.',
    parameters: extractTextFromImageSchema,
    execute: async (args) => {
      const context = getContext();

      const regionText = args.region
        ? ` Focus on the region at position (${args.region.x}, ${args.region.y}) with size ${args.region.width}x${args.region.height} pixels.`
        : '';

      const prompt = `Extract all visible text from this screenshot.${regionText}

Return the text exactly as it appears, preserving:
- Line breaks where they occur
- Headers and section titles
- Button and link text
- Form labels and input values
- Any error messages or notifications

Format the text to show its structure on the page.`;

      const response = await context.visionProvider.analyze({
        image: args.screenshot,
        prompt,
      });

      return {
        success: true,
        extractedText: response.text,
        model: response.model,
      };
    },
  };
}

// ============================================================================
// Tool Registration Helper
// ============================================================================

/**
 * Register all vision tools with a tool registry
 */
export function registerVisionTools(
  registry: { register: (tool: ToolDefinition) => void },
  getContext: () => VisionToolContext
): void {
  const tools = [
    createAnalyzeScreenshotTool(getContext),
    createIdentifyElementsTool(getContext),
    createSuggestActionTool(getContext),
    createCompareScreenshotsTool(getContext),
    createExtractTextFromImageTool(getContext),
  ];

  for (const tool of tools) {
    registry.register(tool);
  }
}

/**
 * Get all vision tool definitions
 */
export function getVisionTools(
  getContext: () => VisionToolContext
): ToolDefinition[] {
  return [
    createAnalyzeScreenshotTool(getContext),
    createIdentifyElementsTool(getContext),
    createSuggestActionTool(getContext),
    createCompareScreenshotsTool(getContext),
    createExtractTextFromImageTool(getContext),
  ];
}
