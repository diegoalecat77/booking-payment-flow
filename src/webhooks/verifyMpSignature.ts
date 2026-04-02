import crypto from 'crypto';

export function parseSignature(header?: string): { ts?: string; v1?: string } {
  const parts = String(header ?? '').split(',').map((part) => part.trim()).filter(Boolean);
  const out: { ts?: string; v1?: string } = {};
  for (const part of parts) {
    const [key, value] = part.split('=');
    if (key === 'ts') out.ts = value;
    if (key === 'v1') out.v1 = value;
  }
  return out;
}

function timingSafeEqualHex(a: string, b: string): boolean {
  if (!a || !b || a.length !== b.length) return false;
  return crypto.timingSafeEqual(Buffer.from(a, 'hex'), Buffer.from(b, 'hex'));
}

export function verifyMpSignature(params: {
  secret: string;
  xSignature?: string;
  xRequestId?: string;
  dataId: string;
}): boolean {
  const { secret, xSignature, xRequestId, dataId } = params;
  if (!secret || !xSignature || !xRequestId) return false;

  const { ts, v1 } = parseSignature(xSignature);
  if (!ts || !v1) return false;

  const manifest = `id:${dataId};request-id:${xRequestId};ts:${ts};`;
  const expected = crypto.createHmac('sha256', secret).update(manifest).digest('hex');
  return timingSafeEqualHex(expected, v1);
}
