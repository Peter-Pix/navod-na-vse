// Sdílená logika pro volání Ollama Cloud API.
// Všechny LLM cally jdou přes cloud (api.ollama.com), nikdy lokálně.

const OLLAMA_API_URL = 'https://api.ollama.com/api/generate';

export interface OllamaGenerateOptions {
  model: string;
  prompt: string;
  system?: string;
  format?: 'json' | string;
  numPredict?: number;
  stream?: boolean;
}

export interface OllamaGenerateResult {
  response: string;
  [key: string]: unknown;
}

export function getApiKey(): string {
  const key = process.env.OLLAMA_API_KEY;
  if (!key) {
    throw new Error('Missing OLLAMA_API_KEY in environment variables');
  }
  return key;
}

export async function callOllama(options: OllamaGenerateOptions): Promise<OllamaGenerateResult> {
  const apiKey = getApiKey();

  const response = await fetch(OLLAMA_API_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: options.model,
      prompt: options.prompt,
      system: options.system,
      stream: options.stream ?? false,
      format: options.format,
      num_predict: options.numPredict,
    }),
  });

  if (!response.ok) {
    const errorData = await response.text();
    throw new Error(`Ollama Cloud API error: ${response.status} - ${errorData}`);
  }

  return response.json();
}
