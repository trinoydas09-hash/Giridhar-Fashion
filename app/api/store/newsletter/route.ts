import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { checkSlidingRateLimit } from '@/lib/security/rate-limit';
import { subscribeNewsletter } from '@/lib/services/store-repository';

const newsletterSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.'),
});

export async function POST(req: NextRequest) {
  // Best-effort per-instance limit; use a distributed limiter when available.
  const edgeIp = req.headers.get('x-real-ip');
  const forwarded = req.headers.get('x-forwarded-for');
  const clientIp = edgeIp?.trim()
    || forwarded?.split(',').at(-1)?.trim()
    || 'anonymous';
  const limit = checkSlidingRateLimit(`newsletter:${clientIp}`, 5, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: 'Too many subscription attempts. Please try again later.' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } }
    );
  }
  try {
    const body = await req.json();
    const parsed = newsletterSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid email address.' },
        { status: 400 }
      );
    }
    const result = await subscribeNewsletter(parsed.data.email);
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to subscribe right now.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
