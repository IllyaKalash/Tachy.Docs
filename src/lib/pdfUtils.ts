import jsPDF from "jspdf";
import html2canvas from "html2canvas-pro";

/**
 * Wait for all images inside an element to be loaded with a strict timeout.
 */
async function waitForImages(element: HTMLElement, maxWaitMs = 1500): Promise<void> {
  const images = Array.from(element.querySelectorAll("img"));
  if (images.length === 0) return;

  const loadPromises = images.map((img) => {
    if (img.complete && img.naturalWidth > 0) return Promise.resolve();
    return new Promise<void>((resolve) => {
      img.onload = () => resolve();
      img.onerror = () => resolve();
    });
  });

  await Promise.race([
    Promise.all(loadPromises),
    new Promise((resolve) => setTimeout(resolve, maxWaitMs)),
  ]);
}

interface ElementBox {
  top: number;
  bottom: number;
  height: number;
  type: string;
}

export async function exportElementToPdf(
  element: HTMLElement,
  filename: string = "document.pdf"
): Promise<void> {
  // Pre-wait for images
  await waitForImages(element);

  const elementRect = element.getBoundingClientRect();

  // Collect all block elements to prevent splitting them across pages
  const blockSelectors = [
    "img",
    "figure",
    "table",
    "tr",
    "h1", "h2", "h3", "h4", "h5", "h6",
    "blockquote",
    "ul", "ol",
    "p",
    "[data-node-view-wrapper]"
  ];

  const candidateNodes = Array.from(
    element.querySelectorAll<HTMLElement>(blockSelectors.join(","))
  );

  const elementBoxes: ElementBox[] = candidateNodes
    .map((node) => {
      const rect = node.getBoundingClientRect();
      const top = rect.top - elementRect.top;
      const bottom = rect.bottom - elementRect.top;
      const height = rect.height;
      return {
        top,
        bottom,
        height,
        type: node.tagName.toLowerCase(),
      };
    })
    .filter((box) => box.height > 5 && box.top >= 0);

  // High-fidelity rasterization using html2canvas-pro
  const canvas = await html2canvas(element, {
    scale: 2, // 2x DPI for crisp print quality
    useCORS: true,
    allowTaint: true,
    backgroundColor: "#ffffff",
    logging: false,
    imageTimeout: 4000,
    ignoreElements: (el) => {
      return (
        el.classList.contains("print:hidden") ||
        el.hasAttribute("data-rotation-handle") ||
        el.classList.contains("cursor-grab") ||
        el.classList.contains("cursor-grabbing")
      );
    },
    onclone: (clonedDoc) => {
      // Remove broken images that failed to load
      const imgs = clonedDoc.querySelectorAll("img");
      imgs.forEach((img) => {
        if (!img.src || img.naturalWidth === 0) {
          if (img.getAttribute("data-src-failed")) {
            img.remove();
          }
        }
      });

      // Clear selection outlines
      const outlines = clonedDoc.querySelectorAll("[class*='outline']");
      outlines.forEach((el) => {
        el.classList.remove("outline", "outline-2", "outline-[var(--azure)]");
      });

      // Remove borders, shadows, and rounded corners from articles/containers to prevent black/gray borders in PDF export
      const articles = clonedDoc.querySelectorAll("article, [class*='border']");
      articles.forEach((el) => {
        (el as HTMLElement).style.border = "none";
        (el as HTMLElement).style.boxShadow = "none";
        (el as HTMLElement).style.borderRadius = "0";
        el.classList.remove("border", "border-[#e2e8f0]", "dark:border-zinc-800", "shadow-[0_1px_3px_rgba(0,0,0,0.1),0_4px_20px_rgba(0,0,0,0.06)]");
      });
    },
  });

  if (!canvas || canvas.width === 0 || canvas.height === 0) {
    throw new Error("Failed to capture document canvas.");
  }

  // Standard A4 dimensions in mm (210 x 297)
  const pageWidth = 210;
  const pageHeight = 297;
  const marginsMm = { top: 20, bottom: 20, left: 20, right: 20 };

  const contentWidth = Math.max(50, pageWidth - marginsMm.left - marginsMm.right);
  const maxContentHeight = Math.max(50, pageHeight - marginsMm.top - marginsMm.bottom);

  const pdf = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
    compress: true,
  });

  // Calculate slice height in canvas pixels corresponding to one page content area
  const pxMaxPageHeight = Math.floor((canvas.width * maxContentHeight) / contentWidth);
  const scaleRatio = canvas.height / element.offsetHeight;

  // Scale DOM element boxes to canvas pixel coordinates
  const canvasBoxes = elementBoxes.map((b) => ({
    top: Math.round(b.top * scaleRatio),
    bottom: Math.round(b.bottom * scaleRatio),
    height: Math.round(b.height * scaleRatio),
    type: b.type,
  }));

  let renderedHeight = 0;
  const pageCanvasSlices: { canvas: HTMLCanvasElement; heightMm: number }[] = [];

  // Smart Page Slicing: Automatically prevents cutting text or images between pages
  while (renderedHeight < canvas.height - 2) {
    let targetCut = renderedHeight + pxMaxPageHeight;

    if (targetCut >= canvas.height) {
      // Last page slice
      targetCut = canvas.height;
    } else {
      // Find if any image, table, heading, or block element intersects the cut line
      const intersectingBoxes = canvasBoxes.filter(
        (b) => b.top < targetCut && b.bottom > targetCut
      );

      if (intersectingBoxes.length > 0) {
        const primaryIntersector = intersectingBoxes.sort((a, b) => a.top - b.top)[0];

        if (
          primaryIntersector.height <= pxMaxPageHeight * 0.85 &&
          primaryIntersector.top > renderedHeight + Math.min(100, pxMaxPageHeight * 0.2)
        ) {
          targetCut = primaryIntersector.top - 4;
        } else {
          const subTr = intersectingBoxes.find((b) => b.type === "tr");
          if (subTr && subTr.top > renderedHeight + 50) {
            targetCut = subTr.top - 2;
          }
        }
      }
    }

    const currentSliceHeight = Math.max(1, targetCut - renderedHeight);

    const pageCanvas = document.createElement("canvas");
    pageCanvas.width = canvas.width;
    pageCanvas.height = currentSliceHeight;
    const pageCtx = pageCanvas.getContext("2d", { alpha: false });

    if (pageCtx) {
      pageCtx.fillStyle = "#ffffff";
      pageCtx.fillRect(0, 0, pageCanvas.width, pageCanvas.height);
      pageCtx.drawImage(
        canvas,
        0,
        renderedHeight,
        canvas.width,
        currentSliceHeight,
        0,
        0,
        canvas.width,
        currentSliceHeight
      );

      const mmSliceHeight = (currentSliceHeight * contentWidth) / canvas.width;
      pageCanvasSlices.push({ canvas: pageCanvas, heightMm: mmSliceHeight });
    }

    renderedHeight += currentSliceHeight;
  }

  const totalPages = pageCanvasSlices.length;

  pageCanvasSlices.forEach((slice, idx) => {
    if (idx > 0) {
      pdf.addPage();
    }

    const pageDataUrl = slice.canvas.toDataURL("image/jpeg", 0.94);
    pdf.addImage(
      pageDataUrl,
      "JPEG",
      marginsMm.left,
      marginsMm.top,
      contentWidth,
      slice.heightMm,
      undefined,
      "FAST"
    );
  });

  const cleanFilename = filename.endsWith(".pdf") ? filename : `${filename}.pdf`;
  pdf.save(cleanFilename);
}
