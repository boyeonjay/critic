import type { EmailOtpType } from '@supabase/supabase-js'
import { redirect } from 'next/navigation'
import type { NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'

const EMAIL_TYPES: string[] = ['email', 'magiclink', 'signup']

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams
  const code = params.get('code')
  const tokenHash = params.get('token_hash')
  const type = params.get('type')
  const supabase = await createClient()

  let signedIn = false
  if (code) {
    // Default email template. The link must open in the browser that requested it.
    signedIn = !(await supabase.auth.exchangeCodeForSession(code)).error
  } else if (tokenHash && type && EMAIL_TYPES.includes(type)) {
    // Custom email template. The link works in any browser.
    const result = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type: type as EmailOtpType,
    })
    signedIn = !result.error
  }
  redirect(signedIn ? '/my' : '/login?error=link')
}
