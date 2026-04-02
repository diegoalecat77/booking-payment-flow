import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'crypto';
import { parseSignature, verifyMpSignature } from '../src/webhooks/verifyMpSignature';

test('parseSignature extracts ts and v1', () => {
  assert.deepEqual(parseSignature('ts=1700000000,v1=abc123'), { ts: '1700000000', v1: 'abc123' });
});

test('verifyMpSignature accepts a valid manifest signature', () => {
  const secret = 'super_secret_webhook_key_1234567890';
  const xRequestId = 'req_123';
  const dataId = '98765';
  const ts = '1700000000';
  const manifest = `id:${dataId};request-id:${xRequestId};ts:${ts};`;
  const v1 = crypto.createHmac('sha256', secret).update(manifest).digest('hex');

  assert.equal(
    verifyMpSignature({ secret, xSignature: `ts=${ts},v1=${v1}`, xRequestId, dataId }),
    true,
  );
});

test('verifyMpSignature rejects invalid signatures', () => {
  assert.equal(
    verifyMpSignature({ secret: 'super_secret_webhook_key_1234567890', xSignature: 'ts=1700000000,v1=deadbeef', xRequestId: 'req_123', dataId: '98765' }),
    false,
  );
});
