import { NextResponse } from 'next/server';
import { requireAdministrator } from '@/lib/server/adminAuth';
import { AiProvider, testProviderConnection } from '@/lib/server/aiContent';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const auth = await requireAdministrator(request);
    if ('error' in auth) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    let body: { provider?: unknown; model?: unknown };
    try {
      const parsed: unknown = await request.json();
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
      }
      body = parsed as typeof body;
    } catch {
      return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
    }

    const provider: AiProvider = body.provider === 'openrouter' ? 'openrouter' : 'groq';
    const model = typeof body.model === 'string' && body.model.trim() ? body.model.trim() : undefined;

    const result = await testProviderConnection(provider, model);
    return NextResponse.json(result, { status: result.ok ? 200 : 502 });
  } catch (error) {
    console.error('AI connection test failed.', error);
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : 'Connection test failed.' },
      { status: 500 },
    );
  }
}
