import { describe, expect, test } from "bun:test";
import {
  DOCX_MIME_TYPE,
  MAX_DOCX_FILE_SIZE,
  canManageDocument,
  canViewDocument,
  hasZipSignature,
  isDocumentRevisionCurrent,
  validateDocxFile,
} from "./documents.type";

describe("document upload validation", () => {
  test("accepts a supported DOCX within the size limit", () => {
    expect(
      validateDocxFile({
        name: "proposal.docx",
        size: 128,
        type: DOCX_MIME_TYPE,
      }),
    ).toBeNull();
  });

  test("rejects unsupported, empty, and oversized uploads", () => {
    expect(
      validateDocxFile({
        name: "proposal.txt",
        size: 128,
        type: "text/plain",
      }),
    ).toContain(".docx");

    expect(
      validateDocxFile({
        name: "proposal.docx",
        size: 0,
        type: DOCX_MIME_TYPE,
      }),
    ).toContain("empty");

    expect(
      validateDocxFile({
        name: "proposal.docx",
        size: MAX_DOCX_FILE_SIZE + 1,
        type: DOCX_MIME_TYPE,
      }),
    ).toContain("10 MB");
  });

  test("requires a ZIP package signature", () => {
    expect(hasZipSignature(new Uint8Array([0x50, 0x4b, 0x03, 0x04]))).toBe(
      true,
    );
    expect(hasZipSignature(new Uint8Array([0x25, 0x50, 0x44, 0x46]))).toBe(
      false,
    );
  });
});

describe("document access and revisions", () => {
  test("limits unshared documents to their owner", () => {
    expect(canViewDocument("owner", "owner", false)).toBe(true);
    expect(canViewDocument("owner", "other", false)).toBe(false);
    expect(canViewDocument("owner", "other", true)).toBe(true);
  });

  test("keeps sharing and rename management owner-only", () => {
    expect(canManageDocument("owner", "owner")).toBe(true);
    expect(canManageDocument("owner", "editor")).toBe(false);
  });

  test("rejects saves based on a stale revision", () => {
    expect(isDocumentRevisionCurrent(4, 4)).toBe(true);
    expect(isDocumentRevisionCurrent(5, 4)).toBe(false);
  });
});
