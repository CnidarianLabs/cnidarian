/**
 * WhatsApp Business API Adapter
 *
 * Integrates with Meta's WhatsApp Business API for messaging.
 * Supports text messages, media, and template messages.
 */

import type {
  ChannelAdapter,
  GatewayBridge,
  IncomingMessage,
  OutgoingMessage,
  MessageAttachment,
} from '../types.js';

// ============================================================================
// Types
// ============================================================================

/**
 * WhatsApp adapter configuration
 */
export interface WhatsAppConfig {
  /** Access token from Meta Business */
  accessToken: string;
  /** Phone number ID from Meta Business */
  phoneNumberId: string;
  /** Verify token for webhook verification */
  verifyToken: string;
  /** WhatsApp Business API version */
  apiVersion?: string;
  /** Base URL for API (for testing) */
  baseUrl?: string;
}

/**
 * WhatsApp webhook message structure
 */
export interface WhatsAppWebhookPayload {
  object: 'whatsapp_business_account';
  entry: Array<{
    id: string;
    changes: Array<{
      field: string;
      value: {
        messaging_product: 'whatsapp';
        metadata: {
          display_phone_number: string;
          phone_number_id: string;
        };
        contacts?: Array<{
          profile: { name: string };
          wa_id: string;
        }>;
        messages?: WhatsAppMessage[];
        statuses?: WhatsAppStatus[];
      };
    }>;
  }>;
}

/**
 * WhatsApp message structure
 */
export interface WhatsAppMessage {
  from: string;
  id: string;
  timestamp: string;
  type: 'text' | 'image' | 'document' | 'audio' | 'video' | 'sticker' | 'location' | 'contacts' | 'interactive' | 'button' | 'reaction';
  text?: { body: string };
  image?: WhatsAppMediaMessage;
  document?: WhatsAppMediaMessage & { filename?: string };
  audio?: WhatsAppMediaMessage;
  video?: WhatsAppMediaMessage;
  location?: {
    latitude: number;
    longitude: number;
    name?: string;
    address?: string;
  };
  contacts?: Array<{
    name: { formatted_name: string };
    phones?: Array<{ phone: string; type?: string }>;
  }>;
  interactive?: {
    type: string;
    button_reply?: { id: string; title: string };
    list_reply?: { id: string; title: string; description?: string };
  };
  button?: { text: string; payload: string };
  reaction?: { message_id: string; emoji: string };
  context?: {
    from: string;
    id: string;
  };
}

/**
 * WhatsApp media message structure
 */
export interface WhatsAppMediaMessage {
  id: string;
  mime_type?: string;
  sha256?: string;
  caption?: string;
}

/**
 * WhatsApp status update structure
 */
export interface WhatsAppStatus {
  id: string;
  status: 'sent' | 'delivered' | 'read' | 'failed';
  timestamp: string;
  recipient_id: string;
  errors?: Array<{ code: number; title: string; message: string }>;
}

/**
 * WhatsApp send message request
 */
export interface WhatsAppSendRequest {
  messaging_product: 'whatsapp';
  recipient_type: 'individual';
  to: string;
  type: 'text' | 'image' | 'document' | 'audio' | 'video' | 'template' | 'interactive';
  text?: { body: string; preview_url?: boolean };
  image?: { link: string; caption?: string } | { id: string; caption?: string };
  document?: { link: string; caption?: string; filename?: string } | { id: string; caption?: string; filename?: string };
  audio?: { link: string } | { id: string };
  video?: { link: string; caption?: string } | { id: string; caption?: string };
  template?: WhatsAppTemplateMessage;
  interactive?: WhatsAppInteractiveMessage;
}

/**
 * WhatsApp template message
 */
export interface WhatsAppTemplateMessage {
  name: string;
  language: { code: string };
  components?: Array<{
    type: 'header' | 'body' | 'button';
    parameters?: Array<{
      type: 'text' | 'image' | 'document' | 'video';
      text?: string;
      image?: { link: string };
      document?: { link: string };
      video?: { link: string };
    }>;
    sub_type?: 'quick_reply' | 'url';
    index?: number;
  }>;
}

/**
 * WhatsApp interactive message
 */
export interface WhatsAppInteractiveMessage {
  type: 'button' | 'list' | 'product' | 'product_list';
  header?: {
    type: 'text' | 'image' | 'video' | 'document';
    text?: string;
    image?: { link: string };
  };
  body: { text: string };
  footer?: { text: string };
  action: {
    buttons?: Array<{ type: 'reply'; reply: { id: string; title: string } }>;
    button?: string;
    sections?: Array<{
      title?: string;
      rows: Array<{ id: string; title: string; description?: string }>;
    }>;
  };
}

/**
 * WhatsApp API response
 */
export interface WhatsAppSendResponse {
  messaging_product: 'whatsapp';
  contacts: Array<{ input: string; wa_id: string }>;
  messages: Array<{ id: string }>;
}

/**
 * Parsed incoming WhatsApp message
 */
export interface ParsedWhatsAppMessage extends IncomingMessage {
  channelUserId: string;
  channelChatId: string;
  content: string;
  attachments?: MessageAttachment[];
  metadata?: {
    contactName?: string;
    messageType?: string;
    contextMessageId?: string;
    [key: string]: unknown;
  };
}

/**
 * WhatsApp HTTP client interface
 */
export interface WhatsAppHTTPClient {
  post<T>(url: string, data: unknown, headers?: Record<string, string>): Promise<T>;
  get<T>(url: string, headers?: Record<string, string>): Promise<T>;
}

/**
 * Mock HTTP client for testing
 */
export class MockWhatsAppHTTPClient implements WhatsAppHTTPClient {
  public sentMessages: WhatsAppSendRequest[] = [];
  public mockResponses: Map<string, unknown> = new Map();

  async post<T>(url: string, data: unknown): Promise<T> {
    this.sentMessages.push(data as WhatsAppSendRequest);

    const mockResponse = this.mockResponses.get(url);
    if (mockResponse) {
      return mockResponse as T;
    }

    return {
      messaging_product: 'whatsapp',
      contacts: [{ input: (data as WhatsAppSendRequest).to, wa_id: (data as WhatsAppSendRequest).to }],
      messages: [{ id: `wamid.${Date.now()}` }],
    } as T;
  }

  async get<T>(url: string): Promise<T> {
    const mockResponse = this.mockResponses.get(url);
    if (mockResponse) {
      return mockResponse as T;
    }
    throw new Error(`No mock response for GET ${url}`);
  }

  clear(): void {
    this.sentMessages = [];
    this.mockResponses.clear();
  }
}

// ============================================================================
// WhatsApp Adapter
// ============================================================================

/**
 * WhatsApp channel adapter
 */
export class WhatsAppAdapter implements ChannelAdapter {
  readonly name = 'whatsapp';

  private config: Required<WhatsAppConfig>;
  private bridge: GatewayBridge | null = null;
  private httpClient: WhatsAppHTTPClient;

  constructor(config: WhatsAppConfig, httpClient?: WhatsAppHTTPClient) {
    this.config = {
      ...config,
      apiVersion: config.apiVersion || 'v18.0',
      baseUrl: config.baseUrl || 'https://graph.facebook.com',
    };

    this.httpClient = httpClient || this.createDefaultClient();
  }

  /**
   * Create default HTTP client (for production)
   */
  private createDefaultClient(): WhatsAppHTTPClient {
    // In a real implementation, this would use fetch or axios
    // For now, return a mock that throws
    return {
      async post<T>(_url: string, _data: unknown): Promise<T> {
        throw new Error('Default HTTP client not implemented - inject a real client');
      },
      async get<T>(_url: string): Promise<T> {
        throw new Error('Default HTTP client not implemented - inject a real client');
      },
    };
  }

  /**
   * Set the gateway bridge for message routing
   */
  setBridge(bridge: GatewayBridge): void {
    this.bridge = bridge;
  }

  /**
   * Handle incoming webhook from WhatsApp
   */
  async handleWebhook(payload: WhatsAppWebhookPayload): Promise<void> {
    if (!this.bridge) {
      throw new Error('Bridge not configured');
    }

    for (const entry of payload.entry) {
      for (const change of entry.changes) {
        if (change.field === 'messages' && change.value.messages) {
          for (const message of change.value.messages) {
            const contact = change.value.contacts?.find((c) => c.wa_id === message.from);
            const parsed = this.parseIncomingMessage(message, contact);

            if (parsed) {
              const response = await this.bridge.processMessage(parsed);
              await this.sendMessage(message.from, response);
            }
          }
        }
      }
    }
  }

  /**
   * Verify webhook (for Meta verification)
   */
  verifyWebhook(mode: string, token: string, challenge: string): string | null {
    if (mode === 'subscribe' && token === this.config.verifyToken) {
      return challenge;
    }
    return null;
  }

  /**
   * Parse incoming WhatsApp message
   */
  parseIncomingMessage(
    message: WhatsAppMessage,
    contact?: { profile: { name: string }; wa_id: string }
  ): ParsedWhatsAppMessage | null {
    // Get message content based on type
    let content = '';
    const attachments: MessageAttachment[] = [];

    switch (message.type) {
      case 'text':
        content = message.text?.body || '';
        break;

      case 'image':
        if (message.image) {
          content = message.image.caption || '';
          attachments.push({
            type: 'image',
            mediaId: message.image.id,
            mimeType: message.image.mime_type,
          });
        }
        break;

      case 'document':
        if (message.document) {
          content = message.document.caption || '';
          attachments.push({
            type: 'file',
            mediaId: message.document.id,
            mimeType: message.document.mime_type,
            filename: message.document.filename,
          });
        }
        break;

      case 'audio':
        if (message.audio) {
          attachments.push({
            type: 'audio',
            mediaId: message.audio.id,
            mimeType: message.audio.mime_type,
          });
        }
        break;

      case 'video':
        if (message.video) {
          content = message.video.caption || '';
          attachments.push({
            type: 'video',
            mediaId: message.video.id,
            mimeType: message.video.mime_type,
          });
        }
        break;

      case 'location':
        if (message.location) {
          content = `Location: ${message.location.latitude}, ${message.location.longitude}`;
          if (message.location.name) {
            content = `${message.location.name}: ${content}`;
          }
        }
        break;

      case 'interactive':
        if (message.interactive?.button_reply) {
          content = message.interactive.button_reply.title;
        } else if (message.interactive?.list_reply) {
          content = message.interactive.list_reply.title;
        }
        break;

      case 'button':
        content = message.button?.text || '';
        break;

      case 'reaction':
        // Skip reactions as they're not content
        return null;

      default:
        // Unknown message type
        content = `[Unsupported message type: ${message.type}]`;
    }

    return {
      id: message.id,
      channel: 'whatsapp',
      channelUserId: message.from,
      channelChatId: message.from, // In WhatsApp, chat ID is the phone number
      content,
      attachments: attachments.length > 0 ? attachments : undefined,
      timestamp: new Date(parseInt(message.timestamp) * 1000).toISOString(),
      metadata: {
        contactName: contact?.profile.name,
        messageType: message.type,
        contextMessageId: message.context?.id,
      },
    };
  }

  /**
   * Send a message to WhatsApp
   */
  async sendMessage(to: string, message: OutgoingMessage): Promise<{ messageId: string }> {
    const url = `${this.config.baseUrl}/${this.config.apiVersion}/${this.config.phoneNumberId}/messages`;

    // Build the request based on message content
    const request = this.buildSendRequest(to, message);

    const response = await this.httpClient.post<WhatsAppSendResponse>(url, request, {
      Authorization: `Bearer ${this.config.accessToken}`,
      'Content-Type': 'application/json',
    });

    return { messageId: response.messages[0].id };
  }

  /**
   * Send a text message
   */
  async sendTextMessage(to: string, text: string): Promise<{ messageId: string }> {
    return this.sendMessage(to, { content: text });
  }

  /**
   * Send an image message
   */
  async sendImageMessage(
    to: string,
    imageUrl: string,
    caption?: string
  ): Promise<{ messageId: string }> {
    return this.sendMessage(to, {
      content: caption || '',
      attachments: [{ type: 'image', url: imageUrl }],
    });
  }

  /**
   * Send a document message
   */
  async sendDocumentMessage(
    to: string,
    documentUrl: string,
    filename: string,
    caption?: string
  ): Promise<{ messageId: string }> {
    return this.sendMessage(to, {
      content: caption || '',
      attachments: [{ type: 'file', url: documentUrl, filename }],
    });
  }

  /**
   * Send a template message
   */
  async sendTemplateMessage(
    to: string,
    templateName: string,
    languageCode: string,
    components?: WhatsAppTemplateMessage['components']
  ): Promise<{ messageId: string }> {
    const url = `${this.config.baseUrl}/${this.config.apiVersion}/${this.config.phoneNumberId}/messages`;

    const request: WhatsAppSendRequest = {
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to,
      type: 'template',
      template: {
        name: templateName,
        language: { code: languageCode },
        components,
      },
    };

    const response = await this.httpClient.post<WhatsAppSendResponse>(url, request, {
      Authorization: `Bearer ${this.config.accessToken}`,
      'Content-Type': 'application/json',
    });

    return { messageId: response.messages[0].id };
  }

  /**
   * Send an interactive message with buttons
   */
  async sendButtonMessage(
    to: string,
    bodyText: string,
    buttons: Array<{ id: string; title: string }>,
    headerText?: string,
    footerText?: string
  ): Promise<{ messageId: string }> {
    const url = `${this.config.baseUrl}/${this.config.apiVersion}/${this.config.phoneNumberId}/messages`;

    const request: WhatsAppSendRequest = {
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to,
      type: 'interactive',
      interactive: {
        type: 'button',
        header: headerText ? { type: 'text', text: headerText } : undefined,
        body: { text: bodyText },
        footer: footerText ? { text: footerText } : undefined,
        action: {
          buttons: buttons.slice(0, 3).map((btn) => ({
            type: 'reply' as const,
            reply: { id: btn.id, title: btn.title.slice(0, 20) },
          })),
        },
      },
    };

    const response = await this.httpClient.post<WhatsAppSendResponse>(url, request, {
      Authorization: `Bearer ${this.config.accessToken}`,
      'Content-Type': 'application/json',
    });

    return { messageId: response.messages[0].id };
  }

  /**
   * Build send request from outgoing message
   */
  private buildSendRequest(to: string, message: OutgoingMessage): WhatsAppSendRequest {
    // Check for attachments
    if (message.attachments && message.attachments.length > 0) {
      const attachment = message.attachments[0];

      if (attachment.type === 'image' && attachment.url) {
        return {
          messaging_product: 'whatsapp',
          recipient_type: 'individual',
          to,
          type: 'image',
          image: {
            link: attachment.url,
            caption: message.content || undefined,
          },
        };
      }

      if (attachment.type === 'file' && attachment.url) {
        return {
          messaging_product: 'whatsapp',
          recipient_type: 'individual',
          to,
          type: 'document',
          document: {
            link: attachment.url,
            caption: message.content || undefined,
            filename: attachment.filename,
          },
        };
      }

      if (attachment.type === 'video' && attachment.url) {
        return {
          messaging_product: 'whatsapp',
          recipient_type: 'individual',
          to,
          type: 'video',
          video: {
            link: attachment.url,
            caption: message.content || undefined,
          },
        };
      }

      if (attachment.type === 'audio' && attachment.url) {
        return {
          messaging_product: 'whatsapp',
          recipient_type: 'individual',
          to,
          type: 'audio',
          audio: {
            link: attachment.url,
          },
        };
      }
    }

    // Default to text message
    return {
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to,
      type: 'text',
      text: {
        body: message.content,
        preview_url: true,
      },
    };
  }

  /**
   * Start the adapter (no-op for webhook-based adapter)
   */
  async start(): Promise<void> {
    // WhatsApp uses webhooks, no polling to start
  }

  /**
   * Stop the adapter
   */
  async stop(): Promise<void> {
    // Nothing to stop for webhook-based adapter
  }
}
