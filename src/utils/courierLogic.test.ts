import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCourierWhatsAppMessage,
  buildWhatsAppUrl,
  calculateCourierRate,
  COURIER_RATE_MATRIX,
  lookupTracking,
  mergeServiceDefinitions,
  sanitizeCourierRates,
  validateCourierBooking,
} from './courierLogic';
import { ONLINE_SERVICES } from '../data/servicesData';

test('calculateCourierRate computes DTDC Economy Parcel 250g Metro correctly', () => {
  const res = calculateCourierRate('dtdc-economy', 250, 'metro');
  // 201-500g base for dtdc-economy is 80, metro multiplier 1.0, packing <=500g is 10
  assert.equal(res.serviceLabel, 'DTDC Economy Parcel');
  assert.equal(res.baseFreight, 80);
  assert.equal(res.packingHandling, 10);
  assert.equal(res.gstAmount, Math.round((80 + 10) * 0.18));
  assert.equal(res.totalAmount, 80 + 10 + res.gstAmount);
});

test('calculateCourierRate adds extra 500g blocks above 1kg', () => {
  const res = calculateCourierRate('express-air', 1600, 'metro');
  // 1000g = 240, extra 600g => 2 blocks of 85 => 240 + 170 = 410; packing >500g = 20
  assert.equal(res.baseFreight, 410);
  assert.equal(res.packingHandling, 20);
  assert.equal(res.totalAmount, 410 + 20 + Math.round(430 * 0.18));
});

test('calculateCourierRate uses custom edited rate matrix when provided', () => {
  const customMatrix = sanitizeCourierRates([
    {
      ...COURIER_RATE_MATRIX[0],
      ratesByWeight: {
        ...COURIER_RATE_MATRIX[0].ratesByWeight,
        upTo500g: 120,
      },
    },
  ]);
  const res = calculateCourierRate('dtdc-courier', 300, 'metro', customMatrix);
  assert.equal(res.baseFreight, 120);
  assert.equal(res.packingHandling, 10);
  assert.equal(res.gstAmount, Math.round(130 * 0.18));
});

test('sanitizeCourierRates drops legacy India Post entries and strips India Post labels', () => {
  const sanitized = sanitizeCourierRates([
    {
      serviceType: 'speed-post' as unknown as 'dtdc-courier',
      serviceLabel: 'India Post Speed Post',
      carrierBadge: 'India Post',
    },
    {
      serviceType: 'dtdc-courier',
      serviceLabel: 'India Post Courier',
      carrierBadge: 'India Post',
    },
  ]);
  assert.equal(
    sanitized.some((r) => /india\s*post/i.test(r.serviceLabel) || /india\s*post/i.test(r.carrierBadge)),
    false
  );
  assert.equal(sanitized[0].serviceLabel, 'DTDC Courier');
  assert.equal(sanitized[0].carrierBadge, 'DTDC Express / Lite');
});

test('mergeServiceDefinitions applies custom admin service fees', () => {
  const merged = mergeServiceDefinitions(ONLINE_SERVICES, [
    {
      id: 'new-pan',
      govtAndServiceFee: 'Rs. 107 Govt Fee + Rs. 143 Facilitation',
      processingTime: '5–8 Working Days',
    },
    {
      id: 'aadhaar-udyam',
      govtAndServiceFee: 'Govt Fee Free · Rs. 249 Facilitation',
      processingTime: 'Same Day',
    },
  ]);
  const newPan = merged.find((s) => s.id === 'new-pan');
  const udyam = merged.find((s) => s.id === 'aadhaar-udyam');
  assert.equal(newPan?.govtAndServiceFee, 'Rs. 107 Govt Fee + Rs. 143 Facilitation');
  assert.equal(newPan?.processingTime, '5–8 Working Days');
  assert.equal(udyam?.govtAndServiceFee, 'Govt Fee Free · Rs. 249 Facilitation');
});

test('calculateCourierRate computes DTDC Courier 250g Metro correctly', () => {
  const res = calculateCourierRate('dtdc-courier', 250, 'metro');
  // 201-500g base for dtdc-courier is 105, metro multiplier 1.0, packing <=500g is 10
  assert.equal(res.serviceLabel, 'DTDC Courier');
  assert.equal(res.baseFreight, 105);
  assert.equal(res.packingHandling, 10);
  assert.equal(res.gstAmount, Math.round(115 * 0.18));
  assert.equal(res.totalAmount, 115 + res.gstAmount);
});

test('lookupTracking finds seeded DTDC consignment regardless of casing/whitespace', () => {
  const hit = lookupTracking('  pe10045821in ');
  assert.ok(hit);
  assert.equal(hit.trackingId, 'PE10045821IN');
  assert.equal(hit.carrier, 'DTDC Courier');
  assert.equal(hit.currentStatus, 'Out for Delivery');
  assert.equal(lookupTracking('UNKNOWN999'), null);
});

test('validateCourierBooking enforces valid mobile, pincode, and required fields', () => {
  const errors = validateCourierBooking({
    senderName: '',
    senderMobile: '12345',
    receiverName: 'Ankit',
    receiverMobile: '9876543210',
    destinationCity: 'Delhi',
    destinationPin: '1100',
    serviceType: 'dtdc-courier',
    zone: 'metro',
    weightGrams: 300,
    parcelContents: '',
  });
  assert.ok(errors.senderName);
  assert.ok(errors.senderMobile);
  assert.ok(errors.destinationPin);
  assert.ok(errors.parcelContents);
  assert.equal(errors.receiverName, undefined);
});

test('buildWhatsAppUrl produces properly encoded wa.me link', () => {
  const rate = calculateCourierRate('dtdc-courier', 200, 'local');
  const msg = buildCourierWhatsAppMessage(
    {
      senderName: 'Ravi',
      senderMobile: '9839045120',
      receiverName: 'Amit',
      receiverMobile: '9839000001',
      destinationCity: 'Lucknow',
      destinationPin: '226001',
      serviceType: 'dtdc-courier',
      zone: 'within-state',
      weightGrams: 200,
      parcelContents: 'Documents',
    },
    rate,
    'PE999001IN'
  );
  const url = buildWhatsAppUrl('+91 98390 45120', msg);
  assert.match(url, /^https:\/\/wa\.me\/919839045120\?text=/);
  assert.ok(decodeURIComponent(url).includes('PE999001IN'));
});
