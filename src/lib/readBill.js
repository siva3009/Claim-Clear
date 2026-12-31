// Reads a bill inside the browser, for when the AI is not connected.
// The PDF and text reading tools are large, so they load only when needed.
import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import workerPath from 'tesseract.js/dist/worker.min.js?url';
import corePath from 'tesseract.js-core/tesseract-core-lstm.wasm.js?url';
// Kept under its own name, because the reader asks for eng.traineddata.gz in a folder.
import language from '@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz?url';

export async function openBill(file) {
  const canvas = document.createElement('canvas'), ctx = canvas.getContext('2d');
  if (file.type !== 'application/pdf') {
    const img = await createImageBitmap(file), k = Math.min(1, 2200 / Math.max(img.width, img.height));
    canvas.width = img.width * k; canvas.height = img.height * k; ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return { canvas, text: '' };
  }
  const pdf = await import('pdfjs-dist'); pdf.GlobalWorkerOptions.workerSrc = pdfWorker;
  const task = pdf.getDocument({ data: await file.arrayBuffer() });
  try {
    const page = await (await task.promise).getPage(1), size = page.getViewport({ scale: 1 }), viewport = page.getViewport({ scale: 2000 / Math.max(size.width, size.height) });
    // Words at the same height belong to one line of the bill.
    const rows = new Map(); for (const i of (await page.getTextContent()).items) if (i.str?.trim()) { const y = Math.round(i.transform[5] / 3); rows.set(y, [...(rows.get(y) || []), i]); }
    const text = [...rows].sort((a, b) => b[0] - a[0]).map(([, r]) => r.sort((a, b) => a.transform[4] - b.transform[4]).map(i => i.str).join(' ')).join('\n');
    canvas.width = viewport.width; canvas.height = viewport.height; await page.render({ canvas, canvasContext: ctx, viewport }).promise;
    return { canvas, text };
  } finally { await task.destroy(); }
}
export async function scan(canvas) {
  const { createWorker, OEM } = await import('tesseract.js'), abs = u => new URL(u, location.href).href;
  const worker = await createWorker('eng', OEM.LSTM_ONLY, { langPath: abs(language).replace(/\/[^/]*$/, ''), workerPath: abs(workerPath), corePath: abs(corePath), cacheMethod: 'none' });
  try { return (await worker.recognize(canvas)).data.text; } finally { await worker.terminate(); }
}
