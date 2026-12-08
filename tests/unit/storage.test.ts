import { describe, expect, it } from "vitest";
import { validateDownload } from "../../src/lib/storage";

describe("download validation", () => {
  it("accepts a PDF with a valid signature and normalizes its MIME type", async () => {
    const file = new File([Buffer.from("%PDF-1.4\n%%EOF")], "memory.PDF", { type: "application/octet-stream" });
    const result = await validateDownload(file);
    expect(result.mimeType).toBe("application/pdf");
    expect(result.data.subarray(0, 4).toString()).toBe("%PDF");
  });

  it("accepts UTF-8 CSV and TXT files", async () => {
    const csv = await validateDownload(new File(["Вопрос;Ответ\n"], "form.csv", { type: "text/csv" }));
    const txt = await validateDownload(new File(["Памятка"], "memo.txt", { type: "text/plain" }));
    expect(csv.mimeType).toBe("text/csv");
    expect(txt.mimeType).toBe("text/plain");
  });

  it("accepts raster image extensions and validates their signatures", async () => {
    const jpeg = await validateDownload(new File([Buffer.from([0xff, 0xd8, 0xff, 0xe0])], "photo.jpeg"));
    const gif = await validateDownload(new File([Buffer.from("GIF89a")], "animation.gif"));
    const bmp = await validateDownload(new File([Buffer.from("BM")], "image.bmp"));
    const tiff = await validateDownload(new File([Buffer.from([0x49, 0x49, 0x2a, 0x00])], "scan.tiff"));
    expect(jpeg.mimeType).toBe("image/jpeg");
    expect(gif.mimeType).toBe("image/gif");
    expect(bmp.mimeType).toBe("image/bmp");
    expect(tiff.mimeType).toBe("image/tiff");
  });

  it("rejects a renamed executable and unsupported extensions", async () => {
    const renamed = new File([Buffer.from("not a pdf")], "malware.pdf", { type: "application/pdf" });
    const executable = new File([Buffer.from([0x4d, 0x5a])], "malware.exe");
    await expect(validateDownload(renamed)).rejects.toThrow("не соответствует");
    await expect(validateDownload(executable)).rejects.toThrow("Допустимы");
  });
});
