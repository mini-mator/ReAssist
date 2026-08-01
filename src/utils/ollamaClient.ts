export interface OllamaStreamResponse {
  model: string;
  created_at: string;
  response: string;
  done: boolean;
}

export const streamOllamaAnalysis = async (
  systemPrompt: string,
  userPrompt: string,
  onChunk: (text: string) => void,
  onDone: (fullText: string) => void,
  onError: (error: Error) => void
) => {
  try {
    const response = await fetch('http://localhost:11434/api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'llama3.1', // Ensure user has this downloaded
        system: systemPrompt,
        prompt: userPrompt,
        stream: true,
        options: {
          num_ctx: Math.max(4096, Math.ceil((systemPrompt.length + userPrompt.length) / 3))
        }
      })
    });

    if (!response.ok) {
      throw new Error(`Ollama API error: ${response.statusText}. Ensure Ollama is running and OLLAMA_ORIGINS="*" is set.`);
    }

    if (!response.body) {
      throw new Error("No response body");
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder("utf-8");
    let fullText = "";
    let buffer = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      
      const lines = buffer.split('\n');
      buffer = lines.pop() || ""; // The last element is either an incomplete line or empty string
      
      for (const line of lines) {
        if (line.trim() === '') continue;
        try {
          const json: OllamaStreamResponse = JSON.parse(line);
          fullText += json.response;
          onChunk(fullText);
          if (json.done) {
            onDone(fullText);
            return;
          }
        } catch (e) {
          console.warn("Failed to parse Ollama chunk", line);
        }
      }
    }
  } catch (error) {
    console.error("Ollama streaming error:", error);
    onError(error instanceof Error ? error : new Error(String(error)));
  }
};

export const fetchOllamaChecklist = async (
  systemPrompt: string,
  userPrompt: string
): Promise<any> => {
  try {
    const response = await fetch('http://localhost:11434/api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'llama3.1',
        system: systemPrompt,
        prompt: userPrompt,
        stream: false,
        format: 'json',
        options: {
          num_ctx: Math.max(4096, Math.ceil((systemPrompt.length + userPrompt.length) / 3)),
          temperature: 0.1
        }
      })
    });

    if (!response.ok) {
      throw new Error(`Ollama API error: ${response.statusText}`);
    }

    const data = await response.json();
    return JSON.parse(data.response);
  } catch (error) {
    console.error("Ollama checklist error:", error);
    throw error;
  }
};


export const checkModelExists = async (modelName: string): Promise<boolean> => {
  try {
    const response = await fetch('http://localhost:11434/api/tags');
    if (!response.ok) return false;
    const data = await response.json();
    return data.models?.some((m: any) => m.name === modelName || m.name === `${modelName}:latest`) || false;
  } catch (e) {
    // If Ollama is not running, we also consider the model "missing" for now, 
    // though the UI might want to distinguish between "not running" and "missing model".
    return false;
  }
};

export interface PullProgress {
  status: string;
  digest?: string;
  total?: number;
  completed?: number;
}

export const pullModel = async (
  modelName: string,
  onProgress: (progress: PullProgress) => void,
  onComplete: () => void,
  onError: (error: Error) => void
) => {
  try {
    const response = await fetch('http://localhost:11434/api/pull', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: modelName, stream: true })
    });

    if (!response.ok) {
      throw new Error(`Failed to pull model: ${response.statusText}`);
    }
    
    if (!response.body) throw new Error("No response body");

    const reader = response.body.getReader();
    const decoder = new TextDecoder("utf-8");

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      const chunk = decoder.decode(value, { stream: true });
      const lines = chunk.split('\n').filter(line => line.trim() !== '');
      
      for (const line of lines) {
        try {
          const json: PullProgress = JSON.parse(line);
          onProgress(json);
          if (json.status === 'success') {
            onComplete();
            return;
          }
        } catch (e) {
          console.warn("Failed to parse pull chunk", line);
        }
      }
    }
    onComplete();
  } catch (error) {
    console.error("Pull error:", error);
    onError(error instanceof Error ? error : new Error(String(error)));
  }
};

export const fetchOllamaJustification = async (
  reviewTitle: string,
  papers: any[]
): Promise<string> => {
  const paperSummaries = papers.map(p => `- ${p.title} (${p.pubYear}) by ${p.authorString}. Abstract: ${p.abstractText?.substring(0, 500)}...`).join('\n\n');
  const userPrompt = `I am replacing the secondary review "${reviewTitle}" with the following primary research papers:\n\n${paperSummaries}\n\nExplain precisely why these primary papers are superior, empirical replacements for the secondary review. Keep your explanation to one concise paragraph.`;
  
  try {
    const response = await fetch('http://localhost:11434/api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'llama3.1',
        system: "You are an expert academic editor.",
        prompt: userPrompt,
        stream: false,
        options: {
          num_ctx: Math.max(4096, Math.ceil(userPrompt.length / 3)),
          temperature: 0.3
        }
      })
    });

    if (!response.ok) {
      throw new Error(`Ollama API error: ${response.statusText}`);
    }

    const data = await response.json();
    return data.response;
  } catch (error) {
    console.error("Ollama justification error:", error);
    return "Failed to generate justification.";
  }
};


