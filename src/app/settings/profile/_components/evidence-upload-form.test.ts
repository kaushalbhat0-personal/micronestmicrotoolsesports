import { describe, expect, it } from "vitest";
import { BGMI_OWNERSHIP_MAX_ORIGINAL_BYTES } from "@/features/player-profile/domain/bgmi-ownership";
import { validateBgmiEvidenceSelection } from "./evidence-upload-form";

function fakeFile(args: {
  name: string;
  type: string;
  size: number;
}): File {
  const buffer = new Uint8Array(Math.min(args.size, 16));
  const file = new File([buffer], args.name, { type: args.type });
  Object.defineProperty(file, "size", { value: args.size });
  return file;
}

function asList(file: File | null): FileList | null {
  if (file === null) return null;
  return {
    0: file,
    length: 1,
    item: (index: number) => (index === 0 ? file : null),
    [Symbol.iterator]: function* () {
      yield file;
    },
  } as FileList;
}

describe("validateBgmiEvidenceSelection", () => {
  it("treats empty selection / cancel as empty", () => {
    expect(validateBgmiEvidenceSelection(null)).toEqual({
      status: "empty",
      file: null,
      message: null,
    });
    expect(validateBgmiEvidenceSelection(undefined)).toEqual({
      status: "empty",
      file: null,
      message: null,
    });
    const emptyList = {
      length: 0,
      item: () => null,
      [Symbol.iterator]: function* () {
        /* empty */
      },
    } as FileList;
    expect(validateBgmiEvidenceSelection(emptyList)).toEqual({
      status: "empty",
      file: null,
      message: null,
    });
  });

  it("accepts jpeg/png/webp under the size limit", () => {
    for (const type of ["image/jpeg", "image/png", "image/webp"] as const) {
      const file = fakeFile({ name: `shot.${type.split("/")[1]}`, type, size: 1024 });
      const result = validateBgmiEvidenceSelection(asList(file));
      expect(result.status).toBe("valid");
      if (result.status === "valid") {
        expect(result.file.name).toBe(file.name);
      }
    }
  });

  it("rejects unsupported types including pdf/svg/gif", () => {
    for (const type of ["application/pdf", "image/svg+xml", "image/gif", "text/plain"]) {
      const result = validateBgmiEvidenceSelection(
        asList(fakeFile({ name: "bad.bin", type, size: 1024 })),
      );
      expect(result.status).toBe("invalid");
      if (result.status === "invalid") {
        expect(result.message).toMatch(/JPEG, PNG, or WebP/i);
      }
    }
  });

  it("rejects oversized files", () => {
    const result = validateBgmiEvidenceSelection(
      asList(
        fakeFile({
          name: "huge.jpg",
          type: "image/jpeg",
          size: BGMI_OWNERSHIP_MAX_ORIGINAL_BYTES + 1,
        }),
      ),
    );
    expect(result.status).toBe("invalid");
    if (result.status === "invalid") {
      expect(result.message).toMatch(/5 MB/i);
    }
  });

  it("rejects zero-byte files", () => {
    const result = validateBgmiEvidenceSelection(
      asList(fakeFile({ name: "empty.jpg", type: "image/jpeg", size: 0 })),
    );
    expect(result.status).toBe("invalid");
  });
});
