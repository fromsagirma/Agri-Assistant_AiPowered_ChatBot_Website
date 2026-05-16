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
    const pdfParse = require("pdf-parse");
    const parse = typeof pdfParse === "function" ? pdfParse : (pdfParse?.default ?? pdfParse);
    if (typeof parse !== "function") {
      throw new Error("PDF parsing failed: unexpected pdf-parse export.");
    }
    
    const pages = [];
    function render_page(pageData) {
      let render_options = { normalizeWhitespace: false, disableCombineTextItems: false };
      return pageData.getTextContent(render_options).then(function(textContent) {
        let text = '';
        for (let item of textContent.items) {
            text += item.str + " ";
        }
        pages.push({ page: pageData.pageIndex + 1, text: text });
        return text;
      });
    }
    
    await parse(dataBuffer, { pagerender: render_page });
    return pages;
  }

  return [{ page: 1, text: dataBuffer.toString("utf-8").trim() }];
}
