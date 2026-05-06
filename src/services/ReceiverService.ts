import { UdefCompressionEngine } from '../compression/udefCompression';
import { WebCryptoService } from '../crypto/webCrypto';
import { WS_BASE_URL } from '../config';

export class ReceiverService {
  private ws: WebSocket | null = null;
  private code: string;
  private key: CryptoKey | null = null;
  private receivedChunks: ArrayBuffer[] = [];

  constructor(code: string) {
    this.code = code;
  }

  public async startReceiving(onProgress: (percent: number) => void, onComplete: (blob: Blob, filename: string) => void, onError: (err: string) => void) {
    try {
      this.key = await WebCryptoService.deriveKey(this.code);
      this.ws = new WebSocket(`${WS_BASE_URL}/ws/relay?code=${this.code}&role=receiver`);

      this.ws.onopen = () => {
        console.log("Receiver WebSocket connected.");
      };

      this.ws.onmessage = async (event) => {
        if (typeof event.data === "string") {
          if (event.data.startsWith("EOF:")) {
            const filename = event.data.split(":")[1] || "downloaded_file";
            const blob = new Blob(this.receivedChunks);
            onComplete(blob, filename);
            this.ws?.close();
          } else if (event.data.startsWith("ERROR")) {
            onError(event.data);
          }
        } else if (event.data instanceof Blob) {
          // It's a chunk!
          const buffer = await event.data.arrayBuffer();
          const dataView = new DataView(buffer);
          const chunkIndex = dataView.getUint32(0, true);
          const iv = new Uint8Array(buffer.slice(4, 16));
          const encrypted = buffer.slice(16);

          try {
            // 1. Decrypt
            const decrypted = await WebCryptoService.decryptChunk(encrypted, this.key!, iv);

            // 2. Decompress
            const decompressed = await UdefCompressionEngine.decompress(decrypted);

            // Ensure order if out-of-order chunks arrive (basic safety check)
            this.receivedChunks[chunkIndex] = decompressed;

            // Send ACK back to Sender via Relay
            this.ws?.send(`ACK:${chunkIndex}`);

            // Progress is currently indeterminate for receiver, just tick
            onProgress(-1); 
          } catch (err) {
            console.error(`Failed to process chunk ${chunkIndex}`, err);
            // Ignore ACK, sender will timeout and retry
          }
        }
      };

      this.ws.onerror = () => {
        onError("WebSocket error occurred.");
      };

    } catch (e) {
      onError((e as Error).message);
    }
  }
}
