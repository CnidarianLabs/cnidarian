import { readFile, readdir } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const TEMPLATES_DIR = join(__dirname, '..', 'templates');

/**
 * Load a template file by name
 * @param name - Template filename (e.g., 'AGENTS.md')
 * @returns Template content as string
 * @throws Error if template not found
 */
export async function loadTemplate(name: string): Promise<string> {
  const templatePath = join(TEMPLATES_DIR, name);

  try {
    const content = await readFile(templatePath, 'utf-8');
    return content;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      throw new Error(`Template not found: ${name}`);
    }
    throw error;
  }
}

/**
 * List all available templates
 * @returns Array of template filenames
 */
export async function listTemplates(): Promise<string[]> {
  try {
    const files = await readdir(TEMPLATES_DIR);
    return files.filter((f) => f.endsWith('.md'));
  } catch {
    return [];
  }
}
