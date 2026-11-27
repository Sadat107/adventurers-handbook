import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const timestamp = new Date().toISOString();

  // Optional CRON_SECRET verification via ?secret= or Authorization: Bearer <secret>
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret) {
    const querySecret = request.nextUrl.searchParams.get('secret');
    const authHeader = request.headers.get('authorization');
    const bearerSecret = authHeader?.startsWith('Bearer ')
      ? authHeader.slice('Bearer '.length).trim()
      : null;

    if (querySecret !== cronSecret && bearerSecret !== cronSecret) {
      return NextResponse.json(
        { status: 'unauthorized', error: 'Invalid CRON_SECRET', timestamp },
        { status: 401 },
      );
    }
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
  const supabaseKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

  const isMock =
    !supabaseUrl ||
    !supabaseKey ||
    supabaseUrl === 'your_supabase_project_url' ||
    supabaseKey === 'your_supabase_anon_key';

  if (isMock) {
    return NextResponse.json({ status: 'mock_mode', timestamp }, { status: 200 });
  }

  try {
    const baseUrl = supabaseUrl.replace(/\/$/, '');
    const res = await fetch(`${baseUrl}/rest/v1/keep_alive`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: supabaseKey,
        Authorization: `Bearer ${supabaseKey}`,
        Prefer: 'resolution=merge-duplicates,return=minimal',
      },
      body: JSON.stringify({
        id: 1,
        last_ping: timestamp,
        status: 'ok',
      }),
      cache: 'no-store',
    });

    if (!res.ok) {
      const detail = await res.text().catch(() => '');
      return NextResponse.json(
        {
          status: 'error',
          error: `Supabase keep_alive ping failed (${res.status})`,
          detail: detail.slice(0, 300),
          timestamp,
        },
        { status: 500 },
      );
    }

    return NextResponse.json({ status: 'ok', timestamp }, { status: 200 });
  } catch (err) {
    return NextResponse.json(
      {
        status: 'error',
        error: err instanceof Error ? err.message : 'Health check failed',
        timestamp,
      },
      { status: 500 },
    );
  }
}
