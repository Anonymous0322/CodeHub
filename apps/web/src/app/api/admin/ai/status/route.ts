import { NextResponse } from 'next/server';
import { requireAdministrator } from '@/lib/server/adminAuth';
import { getAllProviderStatuses } from '@/lib/server/aiContent';
import { FREE_GROQ_MODELS, FREE_OPENROUTER_MODELS } from '@/lib/admin/generatedLessonSchema';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const auth = await requireAdministrator(request);
    if ('error' in auth) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    return NextResponse.json(
      {
        providers: getAllProviderStatuses(),
        recommendedModels: {
          groq: FREE_GROQ_MODELS,
          openrouter: FREE_OPENROUTER_MODELS,
        },
      },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (error) {
    console.error('Failed to read AI provider status.', error);
    return NextResponse.json({ error: 'Could not read AI provider status.' }, { status: 500 });
  }
}
