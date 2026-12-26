export interface ExplainRequestBody {
  questionId: string;
  part: number;
  theme?: string;
  prompt?: string;
  choices: string[];
  correctIndex: number;
  selectedIndex: number;
  grammarTag?: string;
  transcript?: string;
  documentContext?: string;
  fallbackExplanationFr?: string;
}

export interface ExplainEnv {
  GEMINI_API_KEY?: string;
  GEMINI_MODEL?: string;
  APP_ACCESS_TOKEN?: string;
  ALLOWED_ORIGIN?: string;
}

interface CfEventContext {
  request: Request;
  env: ExplainEnv;
}

type FetchLike = typeof fetch;

const DEFAULT_MODEL = 'gemini-3.8-flash';
const ALLOWED_MODELS = new Set(['gemini-3.8-flash', 'gemini-3.5-flash-lite']);

function buildCorsHeaders(request: Request, env: ExplainEnv): Record<string, string> {
  const configuredOrigin = env.ALLOWED_ORIGIN?.trim();
  const requestOrigin = request.headers.get('Origin') ?? '';

  let allowOrigin = '*';
  if (configuredOrigin) {
    const allowedList = configuredOrigin
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
    if (allowedList.includes(requestOrigin)) {
      allowOrigin = requestOrigin;
    } else if (allowedList.length > 0) {
      allowOrigin = allowedList[0];
    }
  }

  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, X-App-Token',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

function jsonResponse(
  body: Record<string, unknown>,
  status: number,
  corsHeaders: Record<string, string>
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...corsHeaders,
    },
  });
}

function buildPedagogicalPrompt(payload: ExplainRequestBody): string {
  const letters = ['A', 'B', 'C', 'D'];
  const formattedChoices = payload.choices
    .map((choice, idx) => `${letters[idx] ?? String(idx + 1)}. ${choice}`)
    .join('\n');

  const correctLabel = letters[payload.correctIndex] ?? String(payload.correctIndex + 1);
  const selectedLabel = letters[payload.selectedIndex] ?? String(payload.selectedIndex + 1);
  const isCorrect = payload.selectedIndex === payload.correctIndex;

  const lines: string[] = [
    'Tu es un tuteur expert du TOEIC Listening & Reading (objectif B2 >= 785 / C1 >= 945).',
    'Réponds en français, de façon claire, structurée et concise (maximum 140 mots), en Markdown léger (gras + puces courtes).',
    '',
    `Part : ${payload.part}`,
  ];

  if (payload.theme) lines.push(`Thème ETS : ${payload.theme}`);
  if (payload.grammarTag) lines.push(`Point ciblé : ${payload.grammarTag}`);
  if (payload.prompt) lines.push(`Question : ${payload.prompt}`);
  if (payload.transcript) lines.push(`Transcript audio : ${payload.transcript}`);
  if (payload.documentContext) lines.push(`Contexte document : ${payload.documentContext}`);

  lines.push(
    '',
    'Choix proposés :',
    formattedChoices,
    '',
    `Réponse choisie par l'élève : ${selectedLabel} (${isCorrect ? 'CORRECTE' : 'INCORRECTE'})`,
    `Bonne réponse officielle : ${correctLabel}`,
    '',
    'Structure ta réponse en 3 points courts :',
    `1. **Pourquoi ${correctLabel} est correct** (règle grammaticale ou indice de contexte précis).`,
    isCorrect
      ? '2. **Piège évité** (pourquoi un autre distracteur est tentant).'
      : `2. **Pourquoi ${selectedLabel} est faux** (erreur de nature de mot, temps, préposition, faux-ami ou contresens).`,
    '3. **Astuce TOEIC rapide** (1 phrase mémorisable pour le jour J).'
  );

  return lines.join('\n');
}

function resolveModel(env: ExplainEnv): string {
  const candidate = env.GEMINI_MODEL?.trim();
  if (candidate && ALLOWED_MODELS.has(candidate)) {
    return candidate;
  }
  return DEFAULT_MODEL;
}

function isValidPayload(value: unknown): value is ExplainRequestBody {
  if (!value || typeof value !== 'object') return false;
  const body = value as Record<string, unknown>;
  if (typeof body.questionId !== 'string' || body.questionId.trim() === '') return false;
  if (typeof body.part !== 'number' || body.part < 1 || body.part > 7) return false;
  if (!Array.isArray(body.choices) || body.choices.length < 2) return false;
  if (typeof body.correctIndex !== 'number' || body.correctIndex < 0 || body.correctIndex >= body.choices.length) {
    return false;
  }
  if (typeof body.selectedIndex !== 'number' || body.selectedIndex < 0 || body.selectedIndex >= body.choices.length) {
    return false;
  }
  return true;
}

export async function handleExplainRequest(
  request: Request,
  env: ExplainEnv,
  fetchImpl: FetchLike = fetch
): Promise<Response> {
  const corsHeaders = buildCorsHeaders(request, env);

  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  if (request.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405, corsHeaders);
  }

  // Optional shared-secret token verification
  const expectedToken = env.APP_ACCESS_TOKEN?.trim();
  if (expectedToken) {
    const providedToken = request.headers.get('X-App-Token')?.trim() ?? '';
    if (!providedToken || providedToken !== expectedToken) {
      return jsonResponse({ error: 'Unauthorized: invalid X-App-Token' }, 401, corsHeaders);
    }
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return jsonResponse({ error: 'Invalid JSON body' }, 400, corsHeaders);
  }

  if (!isValidPayload(rawBody)) {
    return jsonResponse({ error: 'Invalid explain request payload' }, 400, corsHeaders);
  }

  const apiKey = env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return jsonResponse(
      {
        error: 'GEMINI_API_KEY is not configured',
        explanationMd: rawBody.fallbackExplanationFr ?? '',
        model: 'offline-fallback',
        source: 'offline',
      },
      503,
      corsHeaders
    );
  }

  const model = resolveModel(env);
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const prompt = buildPedagogicalPrompt(rawBody);

  try {
    const upstream = await fetchImpl(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [{ text: prompt }],
          },
        ],
        generationConfig: {
          temperature: 0.25,
          maxOutputTokens: 320,
        },
      }),
    });

    if (!upstream.ok) {
      const errorText = await upstream.text().catch(() => '');
      return jsonResponse(
        {
          error: `Upstream Gemini error (${upstream.status})`,
          details: errorText.slice(0, 200),
        },
        502,
        corsHeaders
      );
    }

    const data = (await upstream.json()) as {
      candidates?: Array<{
        content?: {
          parts?: Array<{ text?: string }>;
        };
      }>;
    };

    const explanationMd =
      data.candidates?.[0]?.content?.parts
        ?.map((part) => part.text ?? '')
        .join('')
        .trim() ?? '';

    if (!explanationMd) {
      return jsonResponse({ error: 'Empty response from Gemini' }, 502, corsHeaders);
    }

    return jsonResponse(
      {
        explanationMd,
        model,
        source: 'api',
      },
      200,
      corsHeaders
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Network error';
    return jsonResponse({ error: message }, 502, corsHeaders);
  }
}

export async function onRequestOptions(context: CfEventContext): Promise<Response> {
  return handleExplainRequest(context.request, context.env);
}

export async function onRequestPost(context: CfEventContext): Promise<Response> {
  return handleExplainRequest(context.request, context.env);
}
