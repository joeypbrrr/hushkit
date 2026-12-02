export declare function deflate(input: Uint8Array | ArrayBuffer | string, options?: { level?: number }): Uint8Array;
export declare function inflate(input: Uint8Array | ArrayBuffer): Uint8Array;
declare const pako: { deflate: typeof deflate; inflate: typeof inflate };
export default pako;
