import { getSearchDocuments } from "@/lib/curriculum";

export const dynamic = "force-static";

export function GET() {
  const docs = getSearchDocuments();
  return Response.json(docs);
}
