/**
 * Tool Registry
 *
 * Manages registration and execution of tools available to agents.
 */

import { z } from 'zod';

// ============================================================================
// Tool Types
// ============================================================================

export interface ToolDefinition<T extends z.ZodType = z.ZodType> {
  name: string;
  description: string;
  parameters: T;
  execute: (args: z.infer<T>) => Promise<unknown>;
  requiresApproval?: boolean;
}

export interface RegisteredTool {
  definition: ToolDefinition;
  enabled: boolean;
}

// ============================================================================
// Tool Registry
// ============================================================================

export class ToolRegistry {
  private tools: Map<string, RegisteredTool> = new Map();

  /**
   * Register a new tool
   */
  register(tool: ToolDefinition): void {
    if (this.tools.has(tool.name)) {
      throw new Error(`Tool already registered: ${tool.name}`);
    }

    this.tools.set(tool.name, {
      definition: tool,
      enabled: true,
    });
  }

  /**
   * Unregister a tool
   */
  unregister(name: string): boolean {
    return this.tools.delete(name);
  }

  /**
   * Get a tool by name
   */
  get(name: string): ToolDefinition | undefined {
    const tool = this.tools.get(name);
    return tool?.enabled ? tool.definition : undefined;
  }

  /**
   * Check if a tool exists and is enabled
   */
  has(name: string): boolean {
    const tool = this.tools.get(name);
    return tool?.enabled ?? false;
  }

  /**
   * Enable or disable a tool
   */
  setEnabled(name: string, enabled: boolean): void {
    const tool = this.tools.get(name);
    if (tool) {
      tool.enabled = enabled;
    }
  }

  /**
   * Get all registered tools
   */
  list(): ToolDefinition[] {
    return Array.from(this.tools.values())
      .filter((t) => t.enabled)
      .map((t) => t.definition);
  }

  /**
   * Get tools that require approval
   */
  getApprovalRequired(): string[] {
    return this.list()
      .filter((t) => t.requiresApproval)
      .map((t) => t.name);
  }

  /**
   * Execute a tool with arguments
   */
  async execute(name: string, args: unknown): Promise<unknown> {
    const tool = this.get(name);

    if (!tool) {
      throw new Error(`Tool not found or disabled: ${name}`);
    }

    // Validate arguments
    const validatedArgs = tool.parameters.parse(args);

    // Execute
    return tool.execute(validatedArgs);
  }

  /**
   * Get tool schemas for LLM
   */
  getSchemas(): Array<{
    name: string;
    description: string;
    parameters: Record<string, unknown>;
  }> {
    return this.list().map((tool) => ({
      name: tool.name,
      description: tool.description,
      parameters: zodToJsonSchema(tool.parameters),
    }));
  }

  /**
   * Clear all tools
   */
  clear(): void {
    this.tools.clear();
  }
}

// ============================================================================
// Zod to JSON Schema Converter
// ============================================================================

/**
 * Convert Zod schema to JSON Schema for LLM consumption
 * This is a simplified version - use zod-to-json-schema for production
 */
function zodToJsonSchema(schema: z.ZodType): Record<string, unknown> {
  // Handle ZodObject
  if (schema instanceof z.ZodObject) {
    const shape = schema.shape;
    const properties: Record<string, unknown> = {};
    const required: string[] = [];

    for (const [key, value] of Object.entries(shape)) {
      properties[key] = zodToJsonSchema(value as z.ZodType);
      if (!(value instanceof z.ZodOptional)) {
        required.push(key);
      }
    }

    return {
      type: 'object',
      properties,
      required: required.length > 0 ? required : undefined,
    };
  }

  // Handle ZodString
  if (schema instanceof z.ZodString) {
    return { type: 'string' };
  }

  // Handle ZodNumber
  if (schema instanceof z.ZodNumber) {
    return { type: 'number' };
  }

  // Handle ZodBoolean
  if (schema instanceof z.ZodBoolean) {
    return { type: 'boolean' };
  }

  // Handle ZodArray
  if (schema instanceof z.ZodArray) {
    return {
      type: 'array',
      items: zodToJsonSchema(schema.element),
    };
  }

  // Handle ZodOptional
  if (schema instanceof z.ZodOptional) {
    return zodToJsonSchema(schema.unwrap());
  }

  // Handle ZodEnum
  if (schema instanceof z.ZodEnum) {
    return {
      type: 'string',
      enum: schema.options,
    };
  }

  // Default fallback
  return { type: 'any' };
}

// ============================================================================
// Default Registry Instance
// ============================================================================

export const defaultToolRegistry = new ToolRegistry();

// ============================================================================
// Built-in Tools
// ============================================================================

/**
 * Calculator tool - example built-in tool
 */
export const calculatorTool: ToolDefinition<typeof calculatorSchema> = {
  name: 'calculator',
  description: 'Evaluate a mathematical expression',
  parameters: z.object({
    expression: z.string().describe('The mathematical expression to evaluate'),
  }),
  execute: async ({ expression }) => {
    // Safe eval using Function constructor (limited to math)
    try {
      // Only allow numbers, operators, parentheses, and common math functions
      const sanitized = expression.replace(/[^0-9+\-*/().%\s]/g, '');
      if (sanitized !== expression) {
        throw new Error('Invalid characters in expression');
      }
      // eslint-disable-next-line no-new-func
      const result = new Function(`return ${sanitized}`)();
      return result;
    } catch (error) {
      throw new Error(`Failed to evaluate: ${expression}`);
    }
  },
};

const calculatorSchema = z.object({
  expression: z.string().describe('The mathematical expression to evaluate'),
});

/**
 * Current time tool
 */
export const currentTimeTool: ToolDefinition = {
  name: 'current_time',
  description: 'Get the current date and time',
  parameters: z.object({
    timezone: z.string().optional().describe('Timezone (e.g., "America/New_York")'),
  }),
  execute: async ({ timezone }) => {
    const now = new Date();
    if (timezone) {
      return now.toLocaleString('en-US', { timeZone: timezone });
    }
    return now.toISOString();
  },
};
