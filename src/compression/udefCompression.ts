/**
 * .udef Lossless Compression Engine (Frontend Implementation)
 * Uses native Web API CompressionStream for high-performance off-main-thread processing.
 */

export class UdefCompressionEngine {
  /**
   * Compresses the provided ArrayBuffer using gzip standard (wrapped as .udef).
   */
  static async compress(data: ArrayBuffer): Promise<ArrayBuffer> {
    const stream = new Blob([data]).stream();
    // @ts-ignore - CompressionStream is available in modern browsers
    const compressedStream = stream.pipeThrough(new CompressionStream('gzip'));
    const compressedResponse = new Response(compressedStream);
    return await compressedResponse.arrayBuffer();
  }

  /**
   * Decompresses the provided .udef compressed ArrayBuffer.
   */
  static async decompress(data: ArrayBuffer): Promise<ArrayBuffer> {
    const stream = new Blob([data]).stream();
    // @ts-ignore - DecompressionStream is available in modern browsers
    const decompressedStream = stream.pipeThrough(new DecompressionStream('gzip'));
    const decompressedResponse = new Response(decompressedStream);
    return await decompressedResponse.arrayBuffer();
  }
}
