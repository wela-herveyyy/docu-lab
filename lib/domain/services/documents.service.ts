import { createDocument as createDocumentUseCase } from "@/lib/domain/usecases/documents/create_document.usecase";
import { getDocument as getDocumentUseCase } from "@/lib/domain/usecases/documents/get_document.usecase";
import { getDocumentContent as getDocumentContentUseCase } from "@/lib/domain/usecases/documents/get_document_content.usecase";
import { listDocuments as listDocumentsUseCase } from "@/lib/domain/usecases/documents/list_documents.usecase";
import { renameDocument as renameDocumentUseCase } from "@/lib/domain/usecases/documents/rename_document.usecase";
import { revokeShare as revokeShareUseCase } from "@/lib/domain/usecases/documents/revoke_share.usecase";
import { saveDocument as saveDocumentUseCase } from "@/lib/domain/usecases/documents/save_document.usecase";
import { shareDocument as shareDocumentUseCase } from "@/lib/domain/usecases/documents/share_document.usecase";
import { getDocumentActivity as getDocumentActivityUseCase } from "@/lib/domain/usecases/documents/get_document_activity.usecase";

export const getDocuments = listDocumentsUseCase;
export const getDocument = getDocumentUseCase;
export const getDocumentContent = getDocumentContentUseCase;
export const createDocument = createDocumentUseCase;
export const renameDocument = renameDocumentUseCase;
export const saveDocument = saveDocumentUseCase;
export const shareDocument = shareDocumentUseCase;
export const revokeShare = revokeShareUseCase;
export const getDocumentActivity = getDocumentActivityUseCase;
