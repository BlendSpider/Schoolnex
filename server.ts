import express, { Request, Response } from 'express';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '2mb' }));

const PORT = Number(process.env.PORT) || 3000;

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in environment secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function handleGeminiError(res: Response, error: unknown) {
  const message = error instanceof Error ? error.message : 'AI request failed';
  console.error('Gemini API error:', message);
  if (message.includes('GEMINI_API_KEY is not configured')) {
    res.status(503).json({
      error: 'Gemini API key is not configured. Please add GEMINI_API_KEY in Settings > Secrets.',
    });
    return;
  }
  if (message.includes('429') || message.includes('RESOURCE_EXHAUSTED')) {
    res.status(429).json({
      error: 'AI quota limit reached. Please check your API key tier in Settings > Secrets.',
    });
    return;
  }
  if (message.includes('API_KEY_INVALID') || message.includes('403') || message.includes('PERMISSION_DENIED')) {
    res.status(403).json({
      error: 'Invalid or unauthorized Gemini API key. Please verify your key in Settings > Secrets.',
    });
    return;
  }
  res.status(500).json({ error: message });
}

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', service: 'schoolnex-api', timestamp: new Date().toISOString() });
});

const assistantSchema = z.object({
  query: z.string().min(1).max(2000),
  role: z.enum(['admin', 'teacher', 'student', 'parent']),
  schoolName: z.string().min(1).max(200),
  contextSummary: z.string().max(12000).optional(),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        text: z.string().max(4000),
      }),
    )
    .max(12)
    .optional(),
});

app.post('/api/ai/assistant', async (req: Request, res: Response) => {
  try {
    const parsed = assistantSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid request payload', details: parsed.error.flatten() });
      return;
    }
    const { query, role, schoolName, contextSummary, history } = parsed.data;
    const ai = getGeminiClient();

    const conversationText = (history ?? [])
      .map((m) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.text}`)
      .join('\n\n');

    const prompt = [
      `Authorized School Context for ${schoolName} (Active Role: ${role.toUpperCase()}):`,
      contextSummary || 'No specific records passed.',
      conversationText ? `Recent conversation:\n${conversationText}` : '',
      `User Request: ${query}`,
    ]
      .filter(Boolean)
      .join('\n\n');

    const systemInstruction = [
      `You are the SCHOOLNEX AI School Intelligence Assistant operating strictly inside ${schoolName}.`,
      `The active user's role is "${role}". Restrict your analysis strictly to the authorized records provided in the prompt.`,
      `Rules:`,
      `1. Never fabricate student names, attendance rates, marks, or payment records. Only cite exact figures from the provided context.`,
      `2. Explicitly note the source of your numbers (e.g., "Based on current attendance records" or "From fee invoices").`,
      `3. Clearly distinguish between suggestions/drafts and completed actions — never claim you modified database records unless confirming a user must approve and click Apply.`,
      `4. Keep answers structured, concise, professional, and scannable with short bullet points or clean tables when listing items.`,
      `5. If a request asks for sensitive operations (deleting records, bulk fee waivers, publishing results), recommend an approval gate.`,
    ].join('\n');

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: prompt,
      system_instruction: systemInstruction,
      generation_config: { thinking_level: 'low' },
      store: false,
    });

    res.json({
      reply: interaction.output_text?.trim() || 'No response generated.',
      role,
      generatedAt: new Date().toISOString(),
    });
  } catch (error) {
    handleGeminiError(res, error);
  }
});

const paperSchema = z.object({
  subject: z.string().min(1).max(100),
  grade: z.string().min(1).max(50),
  topic: z.string().min(1).max(300),
  difficulty: z.enum(['easy', 'medium', 'hard', 'mixed']),
  totalMarks: z.number().int().min(5).max(200),
  questionCount: z.number().int().min(3).max(25),
  includeAnswerKey: z.boolean().optional(),
});

app.post('/api/ai/generate-paper', async (req: Request, res: Response) => {
  try {
    const parsed = paperSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid paper parameters', details: parsed.error.flatten() });
      return;
    }
    const { subject, grade, topic, difficulty, totalMarks, questionCount, includeAnswerKey } = parsed.data;
    const ai = getGeminiClient();

    const prompt = `Create a structured ${difficulty} ${subject} question paper/worksheet for ${grade} covering "${topic}".
Include exactly ${questionCount} questions summing to ${totalMarks} total marks.
Mix question types appropriately (MCQ, Short Answer, Analytical/Problem-Solving).
${includeAnswerKey ? 'Include concise correct answers and grading notes.' : 'Keep answers brief for teacher reference.'}`;

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: prompt,
      system_instruction:
        'You are an expert curriculum designer and assessment specialist. Output strictly valid JSON matching the requested schema.',
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            instructions: { type: 'array', items: { type: 'string' } },
            estimatedMinutes: { type: 'integer' },
            questions: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  number: { type: 'integer' },
                  type: { type: 'string', description: 'MCQ, Short Answer, or Long Answer' },
                  marks: { type: 'integer' },
                  prompt: { type: 'string' },
                  options: { type: 'array', items: { type: 'string' } },
                  answer: { type: 'string' },
                },
                required: ['number', 'type', 'marks', 'prompt', 'answer'],
              },
            },
          },
          required: ['title', 'instructions', 'estimatedMinutes', 'questions'],
        },
      },
    });

    const jsonText = interaction.output_text?.trim() || '{}';
    const paper = JSON.parse(jsonText);
    res.json({ paper, generatedAt: new Date().toISOString() });
  } catch (error) {
    handleGeminiError(res, error);
  }
});

const announcementSchema = z.object({
  topic: z.string().min(2).max(500),
  audience: z.enum(['all', 'parents', 'teachers', 'students', 'class']),
  className: z.string().max(100).optional(),
  tone: z.enum(['formal', 'warm', 'urgent', 'celebratory']),
  schoolName: z.string().min(1).max(200),
});

app.post('/api/ai/draft-announcement', async (req: Request, res: Response) => {
  try {
    const parsed = announcementSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid announcement request', details: parsed.error.flatten() });
      return;
    }
    const { topic, audience, className, tone, schoolName } = parsed.data;
    const ai = getGeminiClient();

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: `Draft a ${tone} school announcement for ${schoolName}.
Target audience: ${audience === 'class' && className ? className : audience}.
Topic / details: ${topic}`,
      system_instruction:
        'Write clear, concise, trustworthy school communications. Output strictly valid JSON with "title" (max 90 chars) and "body" (2-3 crisp paragraphs, plain text).',
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            body: { type: 'string' },
          },
          required: ['title', 'body'],
        },
      },
    });

    const draft = JSON.parse(interaction.output_text?.trim() || '{"title":"","body":""}');
    res.json({ draft, generatedAt: new Date().toISOString() });
  } catch (error) {
    handleGeminiError(res, error);
  }
});

const summarizeSchema = z.object({
  kind: z.enum(['attendance', 'academics', 'document']),
  content: z.string().min(10).max(16000),
  schoolName: z.string().min(1).max(200),
});

app.post('/api/ai/summarize', async (req: Request, res: Response) => {
  try {
    const parsed = summarizeSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid summarize payload', details: parsed.error.flatten() });
      return;
    }
    const { kind, content, schoolName } = parsed.data;
    const ai = getGeminiClient();

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: `Summarize the following ${kind} content for ${schoolName}:\n\n${content}`,
      system_instruction:
        'Provide an executive summary in 3-5 crisp bullet points highlighting key metrics, risks or exceptions, and recommended next actions. Never fabricate data beyond what is supplied.',
      generation_config: { thinking_level: 'low' },
      store: false,
    });

    res.json({
      summary: interaction.output_text?.trim() || 'No summary generated.',
      generatedAt: new Date().toISOString(),
    });
  } catch (error) {
    handleGeminiError(res, error);
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SCHOOLNEX server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
