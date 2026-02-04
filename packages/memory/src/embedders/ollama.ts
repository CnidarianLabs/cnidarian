import type { EmbeddingProvider } from '../client.js';

export interface OllamaEmbedderConfig {
  host?: string;
  model?: string;
}

/**
 * Embedding provider using Ollama's embedding API
 */
export class OllamaEmbedder implements EmbeddingProvider {
  private host: string;
  private model: string;

  constructor(config: OllamaEmbedderConfig = {}) {
    this.host = config.host ?? process.env.OLLAMA_HOST ?? 'http://127.0.0.1:11434';
    this.model = config.model ?? process.env.OLLAMA_EMBED_MODEL ?? 'nomic-embed-text';
  }

  async embed(text: string): Promise<number[]> {
    const response = await fetch(`${this.host}/api/embeddings`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: this.model,
        prompt: text,
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Ollama embedding failed: ${error}`);
    }

    const data = (await response.json()) as { embedding: number[] };
    return data.embedding;
  }
}
