import { INBOX, DEMO_USER } from "@/lib/inbox";
import { classifyInbox } from "@/lib/vacation-filter";

export async function GET() {
  return Response.json({ user: DEMO_USER, emails: classifyInbox(INBOX) });
}
