import { INBOX, DEMO_USER } from "@/lib/inbox";

export async function GET() {
  return Response.json({ user: DEMO_USER, emails: INBOX });
}
