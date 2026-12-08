import { getDocumentAction } from "@/lib/domain/actions/documents.actions";
import { getSession } from "@/lib/domain/services/auth.service";
import { getDocumentActivity } from "@/lib/domain/services/documents.service";
import type { DocumentActivityItem } from "@/lib/entities/documents.type";

type RouteContext = {
  params: Promise<{ documentId: string }>;
};

const encoder = new TextEncoder();

function delay(milliseconds: number, signal: AbortSignal) {
  return new Promise<void>((resolve) => {
    const timeout = setTimeout(resolve, milliseconds);
    const abort = () => {
      clearTimeout(timeout);
      resolve();
    };
    signal.addEventListener("abort", abort, { once: true });
  });
}

function encodeActivity(activity: DocumentActivityItem) {
  return encoder.encode(
    `id: ${activity.revision}\nevent: activity\ndata: ${JSON.stringify(activity)}\n\n`,
  );
}

export async function GET(request: Request, context: RouteContext) {
  const { documentId } = await context.params;
  const session = await getSession();

  if (!session) {
    return Response.json(
      { error: "Authentication required." },
      { status: 401 },
    );
  }

  const document = await getDocumentAction(documentId);
  if (!document.ok) {
    return Response.json(
      { error: document.error },
      { status: document.code === "forbidden" ? 401 : 404 },
    );
  }

  const url = new URL(request.url);
  const requestedRevision = Number(
    request.headers.get("Last-Event-ID") ?? url.searchParams.get("after"),
  );
  let cursor = Number.isInteger(requestedRevision)
    ? Math.min(document.data.revision, requestedRevision)
    : document.data.revision;
  let lastHeartbeat = Date.now();
  const abortController = new AbortController();
  const cancel = () => abortController.abort();
  request.signal.addEventListener("abort", cancel, { once: true });

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(encoder.encode("retry: 2000\n: connected\n\n"));

      const poll = async () => {
        while (!abortController.signal.aborted) {
          try {
            const result = await getDocumentActivity({
              documentId,
              userId: session.user.id,
              afterRevision: cursor,
            });

            if (!result.ok) {
              controller.enqueue(
                encoder.encode(
                  `event: access-lost\ndata: ${JSON.stringify({ error: result.error })}\n\n`,
                ),
              );
              controller.close();
              break;
            }

            for (const activity of result.data) {
              cursor = activity.revision;
              controller.enqueue(encodeActivity(activity));
            }

            if (Date.now() - lastHeartbeat >= 15000) {
              controller.enqueue(encoder.encode(": heartbeat\n\n"));
              lastHeartbeat = Date.now();
            }

            await delay(1500, abortController.signal);
          } catch (error) {
            if (!abortController.signal.aborted) {
              controller.error(error);
            }
            break;
          }
        }
      };

      void poll().finally(() => {
        request.signal.removeEventListener("abort", cancel);
      });
    },
    cancel() {
      request.signal.removeEventListener("abort", cancel);
      abortController.abort();
    },
  });

  request.signal.addEventListener(
    "abort",
    () => {
      if (!abortController.signal.aborted) {
        abortController.abort();
      }
    },
    { once: true },
  );

  return new Response(stream, {
    headers: {
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "Content-Type": "text/event-stream; charset=utf-8",
      "X-Accel-Buffering": "no",
    },
  });
}
