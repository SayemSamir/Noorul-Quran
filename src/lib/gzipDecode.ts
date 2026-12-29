import { gunzipSync } from 'fflate';

/**
 * Safely decodes a possibly-gzipped binary payload into UTF-8 text.
 * - If bytes are already uncompressed UTF-8 (no gzip magic header 0x1f 0x8b), decodes directly.
 * - If gzipped, uses native DecompressionStream when available and falls back to pure-JS
 *   fflate.gunzipSync for older or quirky Android/MIUI WebViews.
 */
export async function decodeMaybeGzipText(buffer: ArrayBuffer): Promise<string> {
  const bytes = new Uint8Array(buffer);
  if (bytes.byteLength === 0) {
    throw new Error('Empty payload');
  }

  const isGzip = bytes.byteLength >= 2 && bytes[0] === 0x1f && bytes[1] === 0x8b;
  if (!isGzip) {
    return new TextDecoder('utf-8').decode(bytes);
  }

  if (typeof DecompressionStream !== 'undefined') {
    try {
      const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
      const decompressed = await new Response(stream).arrayBuffer();
      if (decompressed.byteLength > 0) {
        return new TextDecoder('utf-8').decode(decompressed);
      }
    } catch {
      // Fall through to pure-JS gunzipSync below
    }
  }

  const inflated = gunzipSync(bytes);
  return new TextDecoder('utf-8').decode(inflated);
}
