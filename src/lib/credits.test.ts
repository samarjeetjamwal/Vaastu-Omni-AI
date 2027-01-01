import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ADMIN_EMAIL,
  BUY_CREDITS_LABEL,
  CREDITS_KV_NAMESPACE_ID,
  RAZORPAY_PAYMENT_URL,
  isCreditOrAuthErrorStatus,
  parseCreditRecord,
  timingSafeEqualStr,
} from './credits';

test('credit constants match configured Razorpay pricing, link, admin, and KV namespace', () => {
  assert.equal(BUY_CREDITS_LABEL, 'Buy Credits (₹399 for 4 Queries)');
  assert.equal(RAZORPAY_PAYMENT_URL, 'https://u.payu.in/PAYUMN/SrR73cab3vfz');
  assert.equal(ADMIN_EMAIL, 'samarjeetjamwal@gmail.com');
  assert.equal(CREDITS_KV_NAMESPACE_ID, '72a7d3caa7384cfdbdec0ff8dad2f71a');
});

test('timingSafeEqualStr handles exact matches, length mismatches, and empty strings', () => {
  assert.equal(timingSafeEqualStr('secret-123', 'secret-123'), true);
  assert.equal(timingSafeEqualStr('secret-123', 'secret-124'), false);
  assert.equal(timingSafeEqualStr('secret', 'secret-longer'), false);
  assert.equal(timingSafeEqualStr('', ''), false);
});

test('parseCreditRecord supports numeric strings and JSON credit payloads', () => {
  assert.deepEqual(parseCreditRecord('4'), { credits: 4 });
  assert.equal(parseCreditRecord('0')?.credits, 0);
  const obj = parseCreditRecord('{"credits": 3, "accessCode": "VAASTU-99", "email": "User@Test.com"}');
  assert.equal(obj?.credits, 3);
  assert.equal(obj?.code, 'VAASTU-99');
  assert.equal(obj?.email, 'user@test.com');
  assert.equal(parseCreditRecord('{"remaining": 2}')?.credits, 2);
  assert.equal(parseCreditRecord('not-json'), null);
  assert.equal(parseCreditRecord(null), null);
});

test('isCreditOrAuthErrorStatus flags HTTP 401 and 403 strictly', () => {
  assert.equal(isCreditOrAuthErrorStatus(401), true);
  assert.equal(isCreditOrAuthErrorStatus(403), true);
  assert.equal(isCreditOrAuthErrorStatus(429), false);
  assert.equal(isCreditOrAuthErrorStatus(500), false);
  assert.equal(isCreditOrAuthErrorStatus(null), false);
});
