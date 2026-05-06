/**
 * WebCrypto E2EE Service
 * Handles Zero-Knowledge encryption/decryption of file chunks using AES-GCM.
 */

export class WebCryptoService {
  /**
   * Derives an AES-GCM key from a string code (e.g. 6-digit pin or custom code).
   */
  static async deriveKey(code: string): Promise<CryptoKey> {
    const encoder = new TextEncoder();
    const keyMaterial = await window.crypto.subtle.importKey(
      "raw",
      encoder.encode(code),
      { name: "PBKDF2" },
      false,
      ["deriveBits", "deriveKey"]
    );

    // Use a fixed salt for simplicity in this demo, but in production, 
    // it should be securely generated and shared.
    const salt = encoder.encode("cyphershare-enterprise-salt");

    return window.crypto.subtle.deriveKey(
      {
        name: "PBKDF2",
        salt: salt,
        iterations: 100000,
        hash: "SHA-256",
      },
      keyMaterial,
      { name: "AES-GCM", length: 256 },
      true,
      ["encrypt", "decrypt"]
    );
  }

  /**
   * Encrypts a chunk of data. Returns the encrypted buffer and IV.
   */
  static async encryptChunk(data: ArrayBuffer, key: CryptoKey): Promise<{ encrypted: ArrayBuffer, iv: Uint8Array }> {
    const iv = window.crypto.getRandomValues(new Uint8Array(12));
    const encrypted = await window.crypto.subtle.encrypt(
      {
        name: "AES-GCM",
        iv: iv as BufferSource,
      },
      key,
      data
    );
    return { encrypted, iv };
  }

  /**
   * Decrypts a chunk of data.
   */
  static async decryptChunk(encryptedData: ArrayBuffer, key: CryptoKey, iv: Uint8Array): Promise<ArrayBuffer> {
    return window.crypto.subtle.decrypt(
      {
        name: "AES-GCM",
        iv: iv as BufferSource,
      },
      key,
      encryptedData
    );
  }
}
