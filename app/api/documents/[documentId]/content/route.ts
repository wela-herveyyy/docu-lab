import {
  getDocumentContentAction,
  saveDocumentAction,
} from "@/lib/domain/actions/documents.actions";
import { DOCUMENT_CONFLICT_CODE } from "@/lib/entities/documents.type";

type RouteContext = {
  params: Promise<{ documentId: string }>;
};

function statusForCode(code?: string) {
  if (code === "forbidden" || code === "not-found") return 404;
  if (code === DOCUMENT_CONFLICT_CODE) return 409;
  if (code === "validation") return 400;
  return 500;
}

export async function GET(_request: Request, context: RouteContext) {
  const { documentId } = await context.params;
  const result = await getDocumentContentAction(documentId);

  if (!result.ok) {
    return Response.json(
      { error: result.error },
      { status: statusForCode(result.code) },
    );
  }

  return new Response(Buffer.from(result.data.content), {
    status: 200,
    headers: {
      "Cache-Control": "no-store",
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "Content-Disposition": `attachment; filename="${result.data.title}.docx"`,
      "X-Document-Revision": String(result.data.revision),
    },
  });
}

export async function PUT(request: Request, context: RouteContext) {
  const { documentId } = await context.params;
  const expectedRevision = request.headers.get("X-Document-Revision");

  if (!expectedRevision) {
    return Response.json(
      { error: "A document revision is required." },
      { status: 400 },
    );
  }

  const body = await request.arrayBuffer();
  const formData = new FormData();
  formData.set("documentId", documentId);
  formData.set("expectedRevision", expectedRevision);
  formData.set(
    "file",
    new File([body], "document.docx", {
      type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    }),
  );

  const result = await saveDocumentAction(formData);

  if (!result.ok) {
    return Response.json(
      { error: result.error, code: result.code },
      { status: statusForCode(result.code) },
    );
  }

  return Response.json(result.data);
}
