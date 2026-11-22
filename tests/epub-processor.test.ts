import { describe, it, expect } from "bun:test";
import * as fflate from "fflate";
import { parseEpubArrayBuffer } from "../src/lib/epubProcessor";

describe("EPUB Processor Integration", () => {
  it("should parse an EPUB buffer and extract all chapters, title, and word counts", async () => {
    // Generate a valid mock EPUB ZIP archive with 10 chapters
    const containerXml = `<?xml version="1.0"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles>
    <rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>
  </rootfiles>
</container>`;

    let manifestItems = "";
    let spineItems = "";
    const zipFiles: Record<string, Uint8Array> = {
      "META-INF/container.xml": fflate.strToU8(containerXml),
    };

    const chapterCount = 10;
    for (let i = 1; i <= chapterCount; i++) {
      manifestItems += `<item id="ch${i}" href="chapter_${i}.xhtml" media-type="application/xhtml+xml"/>\n`;
      spineItems += `<itemref idref="ch${i}"/>\n`;

      const xhtmlContent = `<?xml version="1.0" encoding="utf-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml">
<head><title>Bab ${i}: Kebangkitan Kaisar Pedang Bagian ${i}</title></head>
<body>
  <h1>Bab ${i}: Kebangkitan Kaisar Pedang Bagian ${i}</h1>
  <p>Ini adalah isi paragraf pertama dari bab ke-${i}. Angin bertiup kencang di atas puncak gunung Qingyun.</p>
  <p>Pedang naga bergetar hebat saat energi kultivasi mencapai puncaknya.</p>
</body>
</html>`;
      zipFiles[`OEBPS/chapter_${i}.xhtml`] = fflate.strToU8(xhtmlContent);
    }

    const opfXml = `<?xml version="1.0" encoding="utf-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="pub-id">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:title>Kaisar Pedang Langit Abadi</dc:title>
    <dc:creator>Cang Yue</dc:creator>
  </metadata>
  <manifest>
    ${manifestItems}
  </manifest>
  <spine>
    ${spineItems}
  </spine>
</package>`;

    zipFiles["OEBPS/content.opf"] = fflate.strToU8(opfXml);

    const zippedUint8 = fflate.zipSync(zipFiles);
    const arrayBuffer = zippedUint8.buffer.slice(
      zippedUint8.byteOffset,
      zippedUint8.byteOffset + zippedUint8.byteLength
    );

    const result = await parseEpubArrayBuffer(arrayBuffer);

    expect(result.title).toBe("Kaisar Pedang Langit Abadi");
    expect(result.author).toBe("Cang Yue");
    expect(result.chapters.length).toBe(10);
    expect(result.chapters[0].title).toBe("Bab 1: Kebangkitan Kaisar Pedang Bagian 1");
    expect(result.chapters[9].title).toBe("Bab 10: Kebangkitan Kaisar Pedang Bagian 10");
    expect(result.totalWords).toBeGreaterThan(0);
    expect(result.chapters[0].content).toContain("Ini adalah isi paragraf pertama");
  });

  it("should throw a descriptive error if not a valid EPUB", async () => {
    const invalidBuffer = new Uint8Array([1, 2, 3, 4]).buffer;
    expect(parseEpubArrayBuffer(invalidBuffer)).rejects.toThrow();
  });
});
