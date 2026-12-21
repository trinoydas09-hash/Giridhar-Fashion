import { createServerClient } from '@supabase/ssr';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get('code');
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  const errorRedirect = () =>
    NextResponse.redirect(new URL('/affiliates/login?recovery_error=1', requestUrl.origin));

  if (!code || !supabaseUrl || !anonKey) {
    return errorRedirect();
  }

  // Keep the PKCE exchange scoped to this callback route. The verifier cookie
  // was created when the affiliate requested the reset email in this browser.
  const response = NextResponse.redirect(
    new URL('/affiliates/login?recovery=1', requestUrl.origin),
  );

  const supabase = createServerClient(supabaseUrl, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });
      },
    },
  });

  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    return errorRedirect();
  }

  return response;
}
