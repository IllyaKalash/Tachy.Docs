/**
 * Helper to bake rotation and dimensions into images for DOCX export.
 * Microsoft Word / OOXML does not parse CSS transforms on <img> tags in HTML.
 * By rendering rotated images onto an HTML5 canvas with transparency and replacing
 * them with rotated PNG data URLs, the rotation is 100% faithfully preserved in .docx files.
 */
export async function rotateImageToDataUrl(
  src: string,
  rotationDeg: number,
  targetWidth?: number | null
): Promise<{ src: string; width?: number }> {
  return new Promise((resolve) => {
    const img = new window.Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const angleRad = (rotationDeg * Math.PI) / 180;
        const naturalWidth = img.naturalWidth || img.width || 300;
        const naturalHeight = img.naturalHeight || img.height || 300;

        // Calculate bounding box of the rotated image
        const absCos = Math.abs(Math.cos(angleRad));
        const absSin = Math.abs(Math.sin(angleRad));
        const boundingWidth = Math.max(1, Math.round(naturalWidth * absCos + naturalHeight * absSin));
        const boundingHeight = Math.max(1, Math.round(naturalWidth * absSin + naturalHeight * absCos));

        const canvas = document.createElement("canvas");
        canvas.width = boundingWidth;
        canvas.height = boundingHeight;
        const ctx = canvas.getContext("2d");

        if (!ctx) {
          resolve({ src });
          return;
        }

        // Draw rotated image centered in bounding box
        ctx.translate(boundingWidth / 2, boundingHeight / 2);
        ctx.rotate(angleRad);
        ctx.drawImage(img, -naturalWidth / 2, -naturalHeight / 2);

        const rotatedDataUrl = canvas.toDataURL("image/png");

        let finalWidth = targetWidth;
        if (targetWidth) {
          const scale = boundingWidth / naturalWidth;
          finalWidth = Math.round(targetWidth * scale);
        }

        resolve({
          src: rotatedDataUrl,
          width: finalWidth || undefined
        });
      } catch (err) {
        console.warn("Canvas rotation export error:", err);
        resolve({ src });
      }
    };
    img.onerror = () => {
      resolve({ src });
    };
    img.src = src;
  });
}

/**
 * Preprocesses HTML content before passing to html-to-docx:
 * - Detects images with data-rotation
 * - Renders their rotated visual state as high-res PNG data URLs
 * - Updates bounding widths
 */
export async function prepareHtmlForDocx(html: string): Promise<string> {
  if (typeof window === "undefined" || !html) return html;

  const parser = new DOMParser();
  const doc = parser.parseFromString(html, "text/html");
  const images = Array.from(doc.querySelectorAll("img"));

  await Promise.all(
    images.map(async (img) => {
      const rotationAttr = img.getAttribute("data-rotation");
      const rotation = rotationAttr ? parseFloat(rotationAttr) : 0;
      const widthAttr = img.getAttribute("width");
      const width = widthAttr ? parseFloat(widthAttr) : null;

      if (rotation && Math.abs(rotation % 360) > 0.01) {
        const src = img.getAttribute("src");
        if (src) {
          const rotated = await rotateImageToDataUrl(src, rotation, width);
          img.setAttribute("src", rotated.src);
          if (rotated.width) {
            img.setAttribute("width", String(rotated.width));
          }
          img.removeAttribute("data-rotation");
        }
      }
    })
  );

  // Handle manual page breaks for Word OOXML
  const pageBreaks = Array.from(doc.querySelectorAll('[data-type="page-break"], .page-break-node'));
  pageBreaks.forEach((pb) => {
    const breakEl = doc.createElement("div");
    breakEl.setAttribute("style", "page-break-after: always; break-after: page;");
    breakEl.innerHTML = "<p>&nbsp;</p>";
    pb.replaceWith(breakEl);
  });

  return doc.body.innerHTML;
}
