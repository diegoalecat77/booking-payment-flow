declare module 'crypto' {
  export function randomBytes(size: number): { toString(encoding: string): string };
  export function randomInt(max: number): number;
  export function createHmac(algorithm: string, key: string): {
    update(data: string): { digest(encoding: 'hex'): string };
  };
  export function timingSafeEqual(a: Uint8Array, b: Uint8Array): boolean;
  const _default: {
    createHmac: typeof createHmac;
    timingSafeEqual: typeof timingSafeEqual;
  };
  export default _default;
}

declare module 'node:test' {
  const test: (name: string, fn: () => void) => void;
  export default test;
}

declare module 'node:assert/strict' {
  const assert: any;
  export default assert;
}

declare var Buffer: {
  from(input: string, encoding?: string): Uint8Array;
};
