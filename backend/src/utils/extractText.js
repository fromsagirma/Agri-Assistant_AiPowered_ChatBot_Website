import fs from "fs";
import path from "path";
import { createRequire } from "module";

const require = createRequire(import.meta.url);

/**
 * @param {string} filePath - Path to saved file (may have no extension, e.g. multer temp)
 * @param {string} [originalName] - Original filename, used to detect PDF/txt (e.g. "doc.pdf")
 */
export async function extractTextFromFile(filePath, originalName = "") {
  const dataBuffer = fs.readFileSync(filePath);
  const name = originalName || path.basename(filePath);
  const isPdf = name.toLowerCase().endsWith(".pdf");

  if (isPdf) {
    // Use pdf-parse 1.x (simple function API). For 2.x use: npm install pdf-parse@1.1.1
    const pdfParse = require("pdf-parse");
    const parse = typeof pdfParse === "function" ? pdfParse : (pdfParse?.default ?? pdfParse);
    if (typeof parse !== "function") {
      throw new Error(
        "PDF parsing failed: unexpected pdf-parse export. Install the classic version: npm install pdf-parse@1.1.1"
      );
    }
    const data = await parse(dataBuffer);
    return (data?.text && String(data.text).trim()) || "";
  }

  return dataBuffer.toString("utf-8").trim();
}
