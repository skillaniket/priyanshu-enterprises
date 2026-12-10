import { UploadedDocument } from '../types/portal';

export const MAX_CLOUD_CHUNK_CHARS = 750000;
export const MAX_CLOUD_TOTAL_DATAURL_CHARS = 4800000;
export const MAX_CLOUD_FILE_BYTES = 3500000;

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Could not read file contents.'));
      }
    };
    reader.onerror = () => reject(reader.error ?? new Error('File read error'));
    reader.readAsDataURL(file);
  });
}

function compressImageDataUrl(dataUrl: string, maxDim = 1280, quality = 0.78): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const ratio = Math.min(1, maxDim / Math.max(img.width, img.height));
      const targetW = Math.max(1, Math.round(img.width * ratio));
      const targetH = Math.max(1, Math.round(img.height * ratio));
      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(dataUrl);
        return;
      }
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, targetW, targetH);
      ctx.drawImage(img, 0, 0, targetW, targetH);

      let out = canvas.toDataURL('image/jpeg', quality);
      if (out.length > MAX_CLOUD_CHUNK_CHARS) {
        out = canvas.toDataURL('image/jpeg', 0.58);
      }
      resolve(out);
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

export async function prepareUploadedDocument(
  slotKey: string,
  slotLabel: string,
  file: File
): Promise<UploadedDocument> {
  const isImage = (file.type || '').startsWith('image/') && !file.type.includes('svg');
  if (!isImage && file.size > MAX_CLOUD_FILE_BYTES) {
    throw new Error(
      `PDF "${file.name}" (${(file.size / (1024 * 1024)).toFixed(1)} MB) is larger than 3.5 MB. Please upload a smaller PDF.`
    );
  }

  const rawDataUrl = await readFileAsDataUrl(file);
  let finalDataUrl = rawDataUrl;
  let finalType = file.type || (file.name.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'application/octet-stream');
  let finalSize = file.size;

  if (isImage) {
    const compressed = await compressImageDataUrl(rawDataUrl);
    if (compressed.length < rawDataUrl.length || rawDataUrl.length > MAX_CLOUD_CHUNK_CHARS) {
      finalDataUrl = compressed;
      finalType = 'image/jpeg';
      finalSize = Math.round((compressed.length * 3) / 4);
    }
  }

  if (finalDataUrl.length > MAX_CLOUD_TOTAL_DATAURL_CHARS) {
    throw new Error(`File "${file.name}" is too large for cloud storage (max 3.5 MB).`);
  }

  return {
    id: `${slotKey}-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    slotLabel,
    fileName: file.name,
    fileSize: finalSize,
    fileType: finalType,
    dataUrl: finalDataUrl,
  };
}

export function dataUrlToBlob(dataUrl: string, fallbackType = 'application/octet-stream'): Blob {
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx === -1) {
    return new Blob([dataUrl], { type: fallbackType });
  }
  const header = dataUrl.slice(0, commaIdx);
  const body = dataUrl.slice(commaIdx + 1);
  const mimeMatch = header.match(/data:([^;]+)/i);
  const mime = mimeMatch ? mimeMatch[1] : fallbackType;

  if (header.includes(';base64')) {
    const binary = atob(body);
    const len = binary.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new Blob([bytes], { type: mime });
  }

  return new Blob([decodeURIComponent(body)], { type: mime });
}

export function dataUrlToObjectUrl(dataUrl: string, fallbackType?: string): string {
  const blob = dataUrlToBlob(dataUrl, fallbackType);
  return URL.createObjectURL(blob);
}

export function downloadDataUrlFile(dataUrl: string, fileName: string, fallbackType?: string): void {
  const blobUrl = dataUrlToObjectUrl(dataUrl, fallbackType);
  const link = document.createElement('a');
  link.href = blobUrl;
  link.download = fileName || 'document';
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => {
    URL.revokeObjectURL(blobUrl);
  }, 4000);
}
