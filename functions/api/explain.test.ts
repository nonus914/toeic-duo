import { describe, it, expect, vi } from 'vitest';
import { handleExplainRequest, type ExplainEnv } from './explain';

const validBody = {
  questionId: 'p5-001',
  part: 5,
  theme: 'offices',
  prompt: 'The report must be ____ by Friday.',
  choices: ['submit', 'submits', 'submitted', 'submitting'],
  correctIndex: 2,
  selectedIndex: 0,
  grammarTag: 'passive',
  fallbackExplanationFr: 'Voix passive : must be + participe passé.',
};

function makePost(body: unknown, headers: Record<string, string> = {}) {
  return new Request('https://toeic.example/api/explain', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...headers,
    },
    body: JSON.stringify(body),
  });
}

describe('Cloudflare Pages Function: /api/explain', () => {
  it('handles OPTIONS preflight with CORS headers', async () => {
    const req = new Request('https://toeic.example/api/explain', {
      method: 'OPTIONS',
      headers: { Origin: 'https://my-app.pages.dev' },
    });
    const env: ExplainEnv = { ALLOWED_ORIGIN: 'https://my-app.pages.dev' };

    const res = await handleExplainRequest(req, env);
    expect(res.status).toBe(204);
    expect(res.headers.get('Access-Control-Allow-Origin')).toBe('https://my-app.pages.dev');
    expect(res.headers.get('Access-Control-Allow-Headers')).toContain('X-App-Token');
  });

  it('rejects non-POST methods with 405', async () => {
    const req = new Request('https://toeic.example/api/explain', { method: 'GET' });
    const res = await handleExplainRequest(req, {});
    expect(res.status).toBe(405);
  });

  it('enforces X-App-Token when APP_ACCESS_TOKEN is configured', async () => {
    const env: ExplainEnv = {
      APP_ACCESS_TOKEN: 'secret-token-123',
      GEMINI_API_KEY: 'fake-key',
    };

    const unauthorized = await handleExplainRequest(makePost(validBody), env);
    expect(unauthorized.status).toBe(401);

    const wrong = await handleExplainRequest(
      makePost(validBody, { 'X-App-Token': 'wrong-token' }),
      env
    );
    expect(wrong.status).toBe(401);
  });

  it('returns 503 with offline fallback when GEMINI_API_KEY is missing', async () => {
    const res = await handleExplainRequest(makePost(validBody), {});
    expect(res.status).toBe(503);
    const data = (await res.json()) as { source: string; explanationMd: string };
    expect(data.source).toBe('offline');
    expect(data.explanationMd).toBe(validBody.fallbackExplanationFr);
  });

  it('rejects invalid payloads with 400', async () => {
    const res = await handleExplainRequest(makePost({ questionId: '' }), {
      GEMINI_API_KEY: 'fake-key',
    });
    expect(res.status).toBe(400);
  });

  it('proxies valid requests to Gemini and supports GEMINI_MODEL override', async () => {
    const mockFetch = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [{ text: '**C** est correct car `be + V-ed` forme le passif.' }],
              },
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );

    const env: ExplainEnv = {
      GEMINI_API_KEY: 'test-gemini-key',
      GEMINI_MODEL: 'gemini-3.5-flash-lite',
      APP_ACCESS_TOKEN: 'ok-token',
    };

    const res = await handleExplainRequest(
      makePost(validBody, { 'X-App-Token': 'ok-token' }),
      env,
      mockFetch as unknown as typeof fetch
    );

    expect(res.status).toBe(200);
    const data = (await res.json()) as { explanationMd: string; model: string; source: string };
    expect(data.source).toBe('api');
    expect(data.model).toBe('gemini-3.5-flash-lite');
    expect(data.explanationMd).toContain('passif');

    expect(mockFetch).toHaveBeenCalledOnce();
    const calledUrl = String(mockFetch.mock.calls[0][0]);
    expect(calledUrl).toContain('gemini-3.5-flash-lite');
  });

  it('returns 502 when upstream Gemini API returns an error', async () => {
    const mockFetch = vi.fn().mockResolvedValue(new Response('rate limited', { status: 429 }));

    const res = await handleExplainRequest(
      makePost(validBody),
      { GEMINI_API_KEY: 'test-key' },
      mockFetch as unknown as typeof fetch
    );

    expect(res.status).toBe(502);
  });
});
