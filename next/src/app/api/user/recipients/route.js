import { getRecentRecipients } from "@/lib/server/recipientHistory"
import { resp } from "@/lib/server/serverUtils"
import { useServerAuth } from "@/lib/server/wrappers/auth"
import { NextResponse } from "next/server"

export async function GET() {
  const headers = { "Cache-Control": "private, no-store" }
  const auth = await useServerAuth().catch(() => null)
  if (!auth) {
    return NextResponse.json(resp("Sign in to see previous recipients."), { status: 401, headers })
  }

  return NextResponse.json(resp({ recipients: await getRecentRecipients(auth.user) }), { headers })
}
