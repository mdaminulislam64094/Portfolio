import dotenv from 'dotenv';
import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import {
  Behavior,
  FunctionDeclaration,
  GoogleGenAI,
  ImageReferenceType,
  ImageTask,
  InteractionStatus,
  LiveServerMessage,
  Modality,
  ThinkingLevel,
  Type,
} from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT || 3000);

function getApiKey(): string | undefined {
  return process.env.GEMINI_API_KEY;
}

// Standard v1 client for general text / image requests
const ai = new GoogleGenAI({
  apiKey: getApiKey(),
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// Dedicated v1beta client for Live API (BidiGenerateContent)
const liveAi = new GoogleGenAI({
  apiKey: getApiKey(),
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// Dedicated v1beta client for Nano Banana 3 hard-mask / advanced editing
const imageBetaAi = new GoogleGenAI({
  apiKey: getApiKey(),
  httpOptions: {
    apiVersion: 'v1beta',
    timeout: 300_000,
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

function formatGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  const lower = raw.toLowerCase();

  if (!getApiKey() || lower.includes('api key') || lower.includes('api_key_invalid')) {
    return {
      status: 400,
      message: 'Gemini API key is missing or invalid. Please check or select your key in Settings > Secrets.',
    };
  }
  if (lower.includes('permission_denied') || lower.includes('403')) {
    return {
      status: 403,
      message: 'Permission denied by Gemini API. Please verify your API key in Settings > Secrets.',
    };
  }
  if (lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota')) {
    return {
      status: 429,
      message:
        'Nano Banana image editing requires a paid-tier Gemini API key or hit a quota limit. Select a billing-enabled API key in Settings > Secrets to run image edits.',
    };
  }
  if (lower.includes('not_found') || lower.includes('404')) {
    return {
      status: 404,
      message: 'Requested Gemini model endpoint was not found. Please verify model configuration.',
    };
  }
  return {
    status: 500,
    message: raw || 'Unexpected error communicating with Gemini API.',
  };
}

interface EditImagePayload {
  imageBase64: string;
  mimeType: string;
  maskBase64?: string;
  point?: { x: number; y: number } | null;
  instruction: string;
  modelChoice?: 'nano-banana-3' | 'nano-banana-lite';
}

async function runNanoBananaEdit(payload: EditImagePayload): Promise<{
  imageDataUrl: string;
  modelUsed: string;
  notes?: string;
}> {
  if (!getApiKey()) {
    throw new Error('Missing GEMINI_API_KEY in server environment.');
  }

  const {
    imageBase64,
    mimeType,
    maskBase64,
    point,
    instruction,
    modelChoice = maskBase64 ? 'nano-banana-3' : 'nano-banana-lite',
  } = payload;

  const cleanImageB64 = imageBase64.replace(/^data:[^;]+;base64,/, '');
  const cleanMaskB64 = maskBase64 ? maskBase64.replace(/^data:[^;]+;base64,/, '') : undefined;

  const pointHint = point
    ? `Target coordinates: horizontal ${Math.round(point.x * 100)}% from left, vertical ${Math.round(point.y * 100)}% from top.`
    : '';

  if (modelChoice === 'nano-banana-3' && cleanMaskB64) {
    const response = await imageBetaAi.models.generateContent({
      model: 'gemini-nano-banana-3',
      contents: {
        parts: [
          {
            inlineData: {
              data: cleanImageB64,
              mimeType: mimeType || 'image/jpeg',
            },
            imageMetadata: {
              referenceType: ImageReferenceType.BASE_IMAGE,
            },
          },
          {
            inlineData: {
              data: cleanMaskB64,
              mimeType: 'image/png',
            },
            imageMetadata: {
              referenceType: ImageReferenceType.MASK,
            },
          },
          {
            text: `Edit only the white masked region of the base image while preserving everything in the black region faithfully. ${pointHint} Instruction: ${instruction}`,
          },
        ],
      },
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
      },
    });

    let imageDataUrl = '';
    let notes = '';
    for (const part of response.candidates?.[0]?.content?.parts ?? []) {
      if (part.thought) continue;
      if (part.inlineData?.data) {
        const outMime = part.inlineData.mimeType ?? 'image/png';
        imageDataUrl = `data:${outMime};base64,${part.inlineData.data}`;
      } else if (part.text) {
        notes += part.text;
      }
    }

    if (!imageDataUrl) {
      throw new Error('Nano Banana 3 did not return an edited image.');
    }

    return { imageDataUrl, modelUsed: 'gemini-nano-banana-3', notes: notes.trim() || undefined };
  }

  // Fast Nano Banana (gemini-3.1-flash-lite-image)
  const parts: Array<{ inlineData?: { data: string; mimeType: string }; text?: string }> = [
    {
      inlineData: {
        data: cleanImageB64,
        mimeType: mimeType || 'image/jpeg',
      },
    },
  ];

  if (cleanMaskB64) {
    parts.push({
      inlineData: {
        data: cleanMaskB64,
        mimeType: 'image/png',
      },
    });
  }

  parts.push({
    text: `Apply a seamless, photorealistic edit to the first image${
      cleanMaskB64 ? ' strictly within the white area shown in the second mask image' : ''
    }. ${pointHint} Keep untouched parts of the picture consistent in lighting, film grain, and composition. Change requested: ${instruction}`,
  });

  const response = await ai.models.generateContent({
    model: 'gemini-3.1-flash-lite-image',
    contents: { parts },
  });

  let imageDataUrl = '';
  let notes = '';
  for (const part of response.candidates?.[0]?.content?.parts ?? []) {
    if (part.thought) continue;
    if (part.inlineData?.data) {
      const outMime = part.inlineData.mimeType ?? 'image/png';
      imageDataUrl = `data:${outMime};base64,${part.inlineData.data}`;
    } else if (part.text) {
      notes += part.text;
    }
  }

  if (!imageDataUrl) {
    throw new Error('Nano Banana did not return an edited image.');
  }

  return { imageDataUrl, modelUsed: 'gemini-3.1-flash-lite-image', notes: notes.trim() || undefined };
}

const applyPointEditTool: FunctionDeclaration = {
  name: 'apply_point_edit',
  description:
    'Applies an image edit to the currently pointed or masked region of the user picture using Nano Banana once the user says what to change.',
  behavior: Behavior.NON_BLOCKING,
  parameters: {
    type: Type.OBJECT,
    properties: {
      instruction: {
        type: Type.STRING,
        description:
          'Detailed visual editing instruction describing exactly what to change in the pointed area of the picture while keeping the rest cohesive.',
      },
      regionSummary: {
        type: Type.STRING,
        description: 'Brief label of what object or area the user pointed at.',
      },
    },
    required: ['instruction'],
  },
};

interface LiveSessionContext {
  imageBase64?: string;
  mimeType?: string;
  maskBase64?: string;
  point?: { x: number; y: number } | null;
  modelChoice?: 'nano-banana-3' | 'nano-banana-lite';
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '25mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, hasGeminiKey: Boolean(getApiKey()) });
  });

  app.post('/api/studio/edit-image', async (req, res) => {
    try {
      const { imageBase64, mimeType, maskBase64, point, instruction, modelChoice } = req.body ?? {};
      if (!imageBase64 || !instruction || typeof instruction !== 'string') {
        res.status(400).json({ error: 'Both an image and an edit instruction are required.' });
        return;
      }

      const result = await runNanoBananaEdit({
        imageBase64,
        mimeType: mimeType || 'image/jpeg',
        maskBase64,
        point,
        instruction,
        modelChoice,
      });

      res.json(result);
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // Vite middleware in dev, static dist in production
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/live' });

  wss.on('connection', async (clientWs: WebSocket) => {
    if (!getApiKey()) {
      clientWs.send(
        JSON.stringify({
          type: 'error',
          error: 'GEMINI_API_KEY is not configured. Add your API key in Settings > Secrets.',
        })
      );
      clientWs.close();
      return;
    }

    const sessionCtx: LiveSessionContext = {};
    let liveSession: Awaited<ReturnType<typeof liveAi.live.connect>> | null = null;
    let isClosed = false;

    const sendSafe = (payload: Record<string, unknown>) => {
      if (!isClosed && clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(JSON.stringify(payload));
      }
    };

    try {
      liveSession = await liveAi.live.connect({
        model: 'gemini-4-live',
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Charon' },
            },
          },
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.LOW,
          },
          tools: [{ functionDeclarations: [applyPointEditTool] }],
          systemInstruction:
            'You are a concise, creative post-production and photo-retouching director assisting inside Mohammad Aminul Islam’s studio portfolio. The user points at a specific spot or painted region on a picture (shown by a bright amber crosshair/ring in the streamed image frames) and speaks out loud what they want changed there. Listen carefully, acknowledge briefly in 1 natural sentence, and immediately call the apply_point_edit tool with a clear, specific visual instruction targeting the pointed region. Do not ask redundant questions unless the request is completely ambiguous.',
        },
        callbacks: {
          onopen: () => {
            sendSafe({ type: 'ready' });
          },
          onmessage: async (message: LiveServerMessage) => {
            const content = message.serverContent;

            if (content?.inputTranscription?.text) {
              sendSafe({ type: 'input_transcript', text: content.inputTranscription.text });
            }
            if (content?.outputTranscription?.text) {
              sendSafe({ type: 'output_transcript', text: content.outputTranscription.text });
            }
            if (content?.interrupted) {
              sendSafe({ type: 'interrupted' });
            }
            if (content?.interactionStatus) {
              sendSafe({
                type: 'interaction_status',
                status:
                  content.interactionStatus === InteractionStatus.IN_PROGRESS ? 'in_progress' : 'idle',
              });
            }

            for (const part of content?.modelTurn?.parts ?? []) {
              if (part.inlineData?.data) {
                sendSafe({ type: 'audio', data: part.inlineData.data });
              }
            }

            for (const call of message.toolCall?.functionCalls ?? []) {
              if (call.name === 'apply_point_edit') {
                const args = (call.args ?? {}) as {
                  instruction?: string;
                  regionSummary?: string;
                };
                const instruction = args.instruction || 'Enhance the pointed area seamlessly';
                sendSafe({
                  type: 'edit_started',
                  instruction,
                  regionSummary: args.regionSummary || 'Pointed region',
                });

                if (!sessionCtx.imageBase64) {
                  const errMsg = 'No image loaded in the studio canvas yet.';
                  sendSafe({ type: 'edit_error', error: errMsg });
                  liveSession?.sendToolResponse({
                    functionResponses: [
                      {
                        id: call.id,
                        name: call.name,
                        response: { error: errMsg },
                      },
                    ],
                  });
                  continue;
                }

                try {
                  const edited = await runNanoBananaEdit({
                    imageBase64: sessionCtx.imageBase64,
                    mimeType: sessionCtx.mimeType || 'image/jpeg',
                    maskBase64: sessionCtx.maskBase64,
                    point: sessionCtx.point,
                    instruction,
                    modelChoice: sessionCtx.modelChoice,
                  });

                  sessionCtx.imageBase64 = edited.imageDataUrl;
                  sendSafe({
                    type: 'edited_image',
                    imageDataUrl: edited.imageDataUrl,
                    modelUsed: edited.modelUsed,
                    instruction,
                  });

                  liveSession?.sendToolResponse({
                    functionResponses: [
                      {
                        id: call.id,
                        name: call.name,
                        response: {
                          result: `Applied Nano Banana edit (${edited.modelUsed}): ${instruction}`,
                        },
                      },
                    ],
                  });
                } catch (err) {
                  const formatted = formatGeminiError(err);
                  sendSafe({ type: 'edit_error', error: formatted.message });
                  liveSession?.sendToolResponse({
                    functionResponses: [
                      {
                        id: call.id,
                        name: call.name,
                        response: { error: formatted.message },
                      },
                    ],
                  });
                }
              }
            }
          },
          onerror: (err: unknown) => {
            const formatted = formatGeminiError(err);
            sendSafe({ type: 'error', error: formatted.message });
          },
          onclose: () => {
            sendSafe({ type: 'closed' });
          },
        },
      });
    } catch (err) {
      const formatted = formatGeminiError(err);
      sendSafe({ type: 'error', error: formatted.message });
      clientWs.close();
      return;
    }

    clientWs.on('message', (raw) => {
      try {
        const msg = JSON.parse(raw.toString());
        if (msg.type === 'audio' && msg.data && liveSession) {
          liveSession.sendRealtimeInput({
            audio: { data: msg.data, mimeType: 'audio/pcm;rate=16000' },
          });
        } else if (msg.type === 'frame_context') {
          if (msg.imageBase64) sessionCtx.imageBase64 = msg.imageBase64;
          if (msg.mimeType) sessionCtx.mimeType = msg.mimeType;
          if (msg.maskBase64 !== undefined) sessionCtx.maskBase64 = msg.maskBase64;
          if (msg.point !== undefined) sessionCtx.point = msg.point;
          if (msg.modelChoice) sessionCtx.modelChoice = msg.modelChoice;

          if (msg.annotatedFrameBase64 && liveSession) {
            const cleanFrame = String(msg.annotatedFrameBase64).replace(
              /^data:image\/[a-zA-Z+]+;base64,/,
              ''
            );
            liveSession.sendRealtimeInput({
              video: { data: cleanFrame, mimeType: 'image/jpeg' },
            });
          }
        } else if (msg.type === 'text' && msg.text && liveSession) {
          liveSession.sendRealtimeInput({ text: String(msg.text) });
        }
      } catch {
        // Ignore malformed client payloads
      }
    });

    clientWs.on('close', () => {
      isClosed = true;
      try {
        liveSession?.close();
      } catch {
        // Ignore close errors
      }
    });
  });

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

export { ImageTask };
