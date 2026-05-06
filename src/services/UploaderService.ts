import { UdefCompressionEngine } from '../compression/udefCompression';
import { WebCryptoService } from '../crypto/webCrypto';
import { WS_BASE_URL } from '../config';

export class UploaderService {
  private ws: WebSocket | null = null;
  private file: File;
  private code: string;
  private key: CryptoKey | null = null;
  private chunkSize = 5 * 1024 * 1024; // 5MB
  private pendingAckResolver: ((value: void) => void) | null = null;
  private expectedAckIndex: number = -1;

  constructor(file: File, code: string) {
    this.file = file;
    this.code = code;
  }

  public async startUpload(onProgress: (percent: number, bytesTransferred: number, totalBytes: number) => void, onComplete: () => void, onError: (err: string) => void) {
    try {
      this.key = await WebCryptoService.deriveKey(this.code);
      this.ws = new WebSocket(`${WS_BASE_URL}/ws/relay?code=${this.code}&role=sender`);
      
      this.ws.onopen = () => {
        console.log("WebSocket connected. Waiting for receiver...");
      };

      this.ws.onmessage = async (event) => {
        if (typeof event.data === 'string') {
          if (event.data === "RECEIVER_READY") {
            console.log("Receiver is ready. Starting chunk transfer...");
            this.sendChunks(onProgress, onComplete).catch(e => onError(e.message));
          } else if (event.data.startsWith("ACK:")) {
            const ackIndex = parseInt(event.data.split(":")[1]);
            if (ackIndex === this.expectedAckIndex && this.pendingAckResolver) {
              this.pendingAckResolver();
              this.pendingAckResolver = null;
            }
          } else if (event.data.startsWith("ERROR")) {
            onError(event.data);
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

  private waitForAck(index: number, timeoutMs = 5000): Promise<void> {
    return new Promise((resolve, reject) => {
      this.expectedAckIndex = index;
      this.pendingAckResolver = resolve;
      
      setTimeout(() => {
        if (this.pendingAckResolver) {
          this.pendingAckResolver = null;
          reject(new Error(`Timeout waiting for ACK for chunk ${index}`));
        }
      }, timeoutMs);
    });
  }

  private async sendChunks(onProgress: (percent: number, bytesTransferred: number, totalBytes: number) => void, onComplete: () => void) {
    if (!this.ws || !this.key) return;

    let offset = 0;
    let chunkIndex = 0;

    while (offset < this.file.size) {
      const chunk = this.file.slice(offset, offset + this.chunkSize);
      const arrayBuffer = await chunk.arrayBuffer();

      // 1. Compress
      const compressed = await UdefCompressionEngine.compress(arrayBuffer);

      // 2. Encrypt
      const { encrypted, iv } = await WebCryptoService.encryptChunk(compressed, this.key);

      // 3. Package and Send (Prefix 4-byte ChunkIndex + IV to the payload)
      const payload = new Uint8Array(4 + iv.length + encrypted.byteLength);
      new DataView(payload.buffer).setUint32(0, chunkIndex, true);
      payload.set(iv, 4);
      payload.set(new Uint8Array(encrypted), 4 + iv.length);

      let retries = 0;
      let ackReceived = false;

      while (!ackReceived && retries < 3) {
        this.ws.send(payload);
        try {
          await this.waitForAck(chunkIndex, 10000); // 10s timeout
          ackReceived = true;
        } catch (err) {
          retries++;
          console.warn(`Retrying chunk ${chunkIndex} (Attempt ${retries})...`);
        }
      }

      if (!ackReceived) {
        throw new Error("Transfer failed after maximum retries.");
      }

      offset += this.chunkSize;
      chunkIndex++;
      const transferred = Math.min(this.file.size, offset);
      onProgress(Math.min(100, Math.round((transferred / this.file.size) * 100)), transferred, this.file.size);
    }

    this.ws.send("EOF:" + this.file.name);
    onComplete();
  }
}
