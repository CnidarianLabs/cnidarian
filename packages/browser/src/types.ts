/**
 * Browser package types
 * @module @cnidarian/browser
 */

/**
 * Browser session configuration
 */
export interface BrowserSessionConfig {
  /** Default timeout for operations in ms */
  timeout?: number;
  /** Viewport width */
  viewportWidth?: number;
  /** Viewport height */
  viewportHeight?: number;
  /** Enable JavaScript */
  javaScriptEnabled?: boolean;
  /** User agent string */
  userAgent?: string;
  /** Session timeout after inactivity (ms) */
  sessionTimeoutMs?: number;
  /** Enable headless mode */
  headless?: boolean;
}

/**
 * Browser session information
 */
export interface BrowserSessionInfo {
  /** Unique session ID */
  id: string;
  /** Agent that owns this session */
  agentId: string;
  /** When the session was created */
  createdAt: Date;
  /** Last activity timestamp */
  lastActivityAt: Date;
  /** Current URL */
  currentUrl: string | null;
  /** Session state */
  state: 'active' | 'idle' | 'destroyed';
}

/**
 * Screenshot options
 */
export interface ScreenshotOptions {
  /** Capture full page or just viewport */
  fullPage?: boolean;
  /** Image format */
  format?: 'png' | 'jpeg';
  /** JPEG quality (0-100) */
  quality?: number;
  /** Clip region */
  clip?: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
}

/**
 * Screenshot result
 */
export interface ScreenshotResult {
  /** Base64 encoded image data */
  data: string;
  /** Image format */
  format: 'png' | 'jpeg';
  /** Viewport dimensions */
  viewport: {
    width: number;
    height: number;
  };
  /** Timestamp */
  timestamp: Date;
}

/**
 * Navigation options
 */
export interface NavigationOptions {
  /** Wait until this event fires */
  waitUntil?: 'load' | 'domcontentloaded' | 'networkidle';
  /** Navigation timeout in ms */
  timeout?: number;
  /** HTTP headers to send */
  headers?: Record<string, string>;
}

/**
 * Navigation result
 */
export interface NavigationResult {
  /** Final URL after redirects */
  url: string;
  /** HTTP status code */
  status: number;
  /** Whether navigation succeeded */
  success: boolean;
  /** Load time in ms */
  loadTimeMs: number;
}

/**
 * Extracted link
 */
export interface ExtractedLink {
  /** Link text */
  text: string;
  /** Link href */
  href: string;
  /** Whether link is internal */
  isInternal: boolean;
}

/**
 * Extracted form field
 */
export interface ExtractedFormField {
  /** Field name */
  name: string;
  /** Field type */
  type: string;
  /** Current value */
  value: string;
  /** Placeholder text */
  placeholder?: string;
  /** Whether field is required */
  required: boolean;
  /** CSS selector */
  selector: string;
}

/**
 * Extracted form
 */
export interface ExtractedForm {
  /** Form ID if present */
  id?: string;
  /** Form action URL */
  action: string;
  /** Form method */
  method: string;
  /** Form fields */
  fields: ExtractedFormField[];
}

/**
 * DOM extraction options
 */
export interface ExtractionOptions {
  /** Include hidden elements */
  includeHidden?: boolean;
  /** Maximum text length */
  maxTextLength?: number;
  /** Selectors to exclude */
  excludeSelectors?: string[];
}

/**
 * Click options
 */
export interface ClickOptions {
  /** Number of clicks */
  clickCount?: number;
  /** Mouse button */
  button?: 'left' | 'right' | 'middle';
  /** Click position offset */
  position?: { x: number; y: number };
  /** Force click even if element is obscured */
  force?: boolean;
  /** Timeout for element to be clickable */
  timeout?: number;
}

/**
 * Type options
 */
export interface TypeOptions {
  /** Delay between keystrokes in ms */
  delay?: number;
  /** Clear existing value before typing */
  clear?: boolean;
  /** Timeout for element to be visible */
  timeout?: number;
}

/**
 * Scroll options
 */
export interface ScrollOptions {
  /** Scroll behavior */
  behavior?: 'auto' | 'smooth';
}

/**
 * Select options
 */
export interface SelectOptions {
  /** Select by label text instead of value */
  byLabel?: boolean;
}

/**
 * Wait for selector options
 */
export interface WaitForSelectorOptions {
  /** Timeout in ms */
  timeout?: number;
  /** State to wait for */
  state?: 'attached' | 'visible' | 'hidden' | 'detached';
}

/**
 * Action result
 */
export interface ActionResult {
  /** Whether action succeeded */
  success: boolean;
  /** Error message if failed */
  error?: string;
  /** Element found */
  elementFound: boolean;
}

/**
 * Text extraction options
 */
export interface TextExtractionOptions {
  /** Maximum length of extracted text */
  maxLength?: number;
  /** Include hidden elements */
  includeHidden?: boolean;
}

/**
 * Structure extraction options
 */
export interface StructureExtractionOptions {
  /** Maximum depth to traverse */
  maxDepth?: number;
  /** Include hidden elements */
  includeHidden?: boolean;
}

/**
 * DOM structure node
 */
export interface DOMStructure {
  /** Element tag name */
  tag: string;
  /** Text content (if any) */
  text?: string;
  /** Element attributes */
  attributes: Record<string, string>;
  /** Child elements */
  children?: DOMStructure[];
}

/**
 * Browser error codes
 */
export type BrowserErrorCode =
  | 'SESSION_NOT_FOUND'
  | 'SESSION_DESTROYED'
  | 'NAVIGATION_FAILED'
  | 'ELEMENT_NOT_FOUND'
  | 'TIMEOUT'
  | 'SCREENSHOT_FAILED'
  | 'EXTRACTION_FAILED'
  | 'ACTION_FAILED'
  | 'URL_NOT_ALLOWED'
  | 'BROWSER_ERROR';

/**
 * Browser-specific error
 */
export class BrowserError extends Error {
  constructor(
    public readonly code: BrowserErrorCode,
    message: string,
    public readonly cause?: unknown
  ) {
    super(message);
    this.name = 'BrowserError';
  }
}
