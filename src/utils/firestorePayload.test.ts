import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BLUEPRINT_LIMITS,
  buildContactInquiryPayload,
  buildCourierPayloads,
  buildRateSettingsPayload,
  buildServiceAttachmentParts,
  buildServiceAttachmentPayload,
  buildServiceRequestPayload,
  sanitizeTrackingId,
} from './firestorePayload';
import { buildSimpleServiceFormEntries } from './formEntries';
import { buildApplicationPdfDocument } from './pdfExport';

test('buildServiceRequestPayload enforces schema bounds and patterns', () => {
  const longText = 'X'.repeat(2500);
  const payload = buildServiceRequestPayload({
    id: 'svc 123!@#',
    referenceNumber: 'new-pan-99',
    serviceId: 'new-pan',
    title: 'New PAN Card',
    applicantName: 'Priyanshu Verma',
    mobile: '8528458256',
    summary: longText,
    whatsappMessage: longText,
    documents: Array.from({ length: 14 }, (_, i) => ({
      slotLabel: `Slot ${i}`,
      fileName: `doc_${i}.pdf`,
    })),
    formEntries: Array.from({ length: 55 }, (_, i) => ({
      label: `Field ${i}`,
      value: `Value ${i}`,
    })),
    ownerId: 'uid_abc_123',
    ownerEmail: 'pccafe.ald@gmail.com',
  });

  assert.match(payload.id, BLUEPRINT_LIMITS.ID_REGEX);
  assert.match(payload.referenceNumber, BLUEPRINT_LIMITS.REF_REGEX);
  assert.equal(payload.summary.length, 600);
  assert.equal(payload.whatsappMessage.length, 2000);
  assert.equal(payload.documents.length, 10);
  assert.equal(payload.formEntries.length, 45);
  assert.equal(payload.status, 'Submitted');
});

test('buildServiceAttachmentPayload and buildServiceAttachmentParts handle single & multi-part PDFs', () => {
  const valid = buildServiceAttachmentPayload({
    id: 'att-1',
    requestId: 'svc-1',
    slotLabel: 'Aadhaar Copy',
    fileName: 'aadhaar.pdf',
    fileType: 'application/pdf',
    fileSize: 45000,
    dataUrl: 'data:application/pdf;base64,JVBERi0xLjQK',
    ownerId: 'uid_1',
  });
  assert.equal(valid.fileName, 'aadhaar.pdf');
  assert.equal(valid.requestId, 'svc-1');

  const bigBody = 'B'.repeat(BLUEPRINT_LIMITS.CHUNK_CHARS * 2 + 123);
  const largeDataUrl = `data:application/pdf;base64,${bigBody}`;
  const parts = buildServiceAttachmentParts({
    id: 'att-large',
    requestId: 'svc-1',
    slotLabel: 'Large Scan PDF',
    fileName: 'large.pdf',
    fileType: 'application/pdf',
    fileSize: 1200000,
    dataUrl: largeDataUrl,
    ownerId: 'uid_1',
  });
  assert.equal(parts.length, 3);
  assert.equal(parts[0].groupId, 'att-large');
  assert.equal(parts[2].partIndex, 2);
  assert.equal(parts[2].totalParts, 3);
  assert.equal(parts.map((p) => p.dataUrl).join(''), largeDataUrl);

  assert.throws(() =>
    buildServiceAttachmentParts({
      id: 'att-huge',
      requestId: 'svc-1',
      slotLabel: 'Huge PDF',
      fileName: 'huge.pdf',
      fileType: 'application/pdf',
      fileSize: 6000000,
      dataUrl: `data:application/pdf;base64,${'A'.repeat(
        BLUEPRINT_LIMITS.CHUNK_CHARS * BLUEPRINT_LIMITS.MAX_PARTS + 100
      )}`,
      ownerId: 'uid_1',
    })
  );
});

test('buildSimpleServiceFormEntries extracts food-license fields cleanly', () => {
  const entries = buildSimpleServiceFormEntries('food-license', {
    fullName: 'Ramesh Gupta',
    mobileNumber: '8528458256',
    emailId: 'ramesh@example.com',
    panNumber: 'ABCDE1234F',
    aadhaarNumber: '123456789012',
    dob: '1990-05-12',
    assessmentYear: '',
    incomeCategory: '',
    gstServiceType: '',
    businessConstitution: 'Sweet Shop / Bakery',
    udyamActivity: '',
    fssaiCategory: 'Basic Registration (Turnover < Rs. 12 Lakh)',
    businessName: 'Prayag Sweets',
    pinCode: '211002',
    address: 'University Road, Prayagraj',
    notes: 'Urgent processing',
    consentAccepted: true,
  });

  assert.ok(entries.some((e) => e.label === 'FSSAI Licence Type' && e.value.includes('Basic Registration')));
  assert.ok(entries.some((e) => e.label === 'Food Business / Shop Name' && e.value === 'Prayag Sweets'));
});

test('buildApplicationPdfDocument generates a valid non-empty multi-detail PDF', () => {
  const doc = buildApplicationPdfDocument({
    referenceNumber: 'PE-FOOD-9001',
    title: 'Food License (FSSAI) Registration',
    applicantName: 'Ramesh Gupta',
    mobile: '8528458256',
    status: 'Submitted',
    createdAt: '2026-12-10T10:00:00.000Z',
    summary: 'Food Business: Prayag Sweets',
    formEntries: [
      { label: 'Applicant Full Name', value: 'Ramesh Gupta' },
      { label: 'Food Business / Shop Name', value: 'Prayag Sweets' },
    ],
    documents: [{ slotLabel: 'Passport Size Photo', fileName: 'photo.jpg' }],
  });

  assert.ok(doc.getNumberOfPages() >= 1);
  const bytes = doc.output('arraybuffer');
  assert.ok(bytes.byteLength > 500);
});

test('buildCourierPayloads strips PII from publicTracking and bounds milestones', () => {
  const { privateRecord, publicRecord } = buildCourierPayloads({
    shipment: {
      trackingId: ' pe1004 5821in ',
      carrier: 'DTDC Courier',
      serviceName: 'DTDC Express / Lite',
      senderName: 'Ravi Kumar',
      receiverName: 'Ankit Sharma',
      originCity: 'Prayagraj, UP (211002)',
      destinationCity: 'Delhi (110001)',
      destinationPin: '110001',
      weightGrams: 0,
      bookedDate: '10 Dec 2026',
      expectedDelivery: '12 Dec 2026',
      currentStatus: 'Booked',
      milestones: [],
    },
    senderMobile: '8528458256',
    receiverMobile: '9876543210',
    totalAmount: 110,
    parcelContents: 'PAN Documents',
    ownerId: 'uid_owner_1',
  });

  assert.equal(privateRecord.trackingId, sanitizeTrackingId('pe10045821in'));
  assert.match(privateRecord.trackingId, BLUEPRINT_LIMITS.TRACKING_ID_REGEX);
  assert.equal(privateRecord.weightGrams, 1);
  assert.equal(publicRecord.milestones.length, 1);
  assert.equal('senderMobile' in publicRecord, false);
  assert.equal('receiverMobile' in publicRecord, false);
  assert.equal('senderName' in publicRecord, false);
  assert.equal('receiverName' in publicRecord, false);
});

test('buildContactInquiryPayload bounds message length and initializes status New', () => {
  const payload = buildContactInquiryPayload({
    id: 'inq-001',
    name: 'Saurabh',
    mobile: '8528458256',
    topic: 'GST Return',
    message: 'Need GSTR-3B filing details',
    ownerId: 'uid_cust_1',
  });

  assert.equal(payload.status, 'New');
  assert.equal(payload.adminReplyNote, '');
  assert.match(payload.id, BLUEPRINT_LIMITS.ID_REGEX);
});

test('buildRateSettingsPayload sanitizes negative prices and bounds all arrays', () => {
  const payload = buildRateSettingsPayload({
    courierRates: [
      {
        serviceType: 'dtdc-courier',
        ratesByWeight: {
          upTo50g: -20,
          upTo200g: 75,
          upTo500g: 99,
          upTo1000g: 140,
          extraPer500g: 40,
        },
        zoneMultipliers: {
          local: 0.01,
          'within-state': 0.9,
          metro: 1.0,
          'rest-of-india': 1.2,
          'north-east-jk': 99,
        },
      },
    ],
    serviceFees: [
      {
        id: 'new-pan',
        govtAndServiceFee: 'Rs. 250 Total',
        processingTime: '5 Days',
      },
    ],
    updatedBy: 'admin_uid_1',
    updatedByEmail: 'pccafe.ald@gmail.com',
  });

  assert.equal(payload.id, 'rates');
  assert.equal(payload.courierRates.length, 5);
  assert.equal(payload.serviceFees.length, 8);
  assert.equal(payload.courierRates[0].ratesByWeight.upTo50g, 1);
  assert.equal(payload.courierRates[0].ratesByWeight.upTo200g, 75);
  assert.equal(payload.courierRates[0].zoneMultipliers.local, 0.1);
  assert.equal(payload.courierRates[0].zoneMultipliers['north-east-jk'], 10);
  assert.equal(payload.serviceFees[0].govtAndServiceFee, 'Rs. 250 Total');
});

test('buildServiceRequestPayload accepts aadhaar-udyam and food-license serviceIds', () => {
  const udyam = buildServiceRequestPayload({
    id: 'svc-udyam-1',
    referenceNumber: 'PE-UDYA-1001',
    serviceId: 'aadhaar-udyam',
    title: 'Udyam (Aadhaar) MSME Registration',
    applicantName: 'Priyanshu Verma',
    mobile: '8528458256',
    summary: 'Enterprise: Verma Traders',
    whatsappMessage: 'Udyam request',
    documents: [],
    ownerId: 'uid_abc_123',
    ownerEmail: 'pccafe.ald@gmail.com',
  });
  const food = buildServiceRequestPayload({
    id: 'svc-food-1',
    referenceNumber: 'PE-FOOD-1002',
    serviceId: 'food-license',
    title: 'Food License (FSSAI) Registration',
    applicantName: 'Priyanshu Verma',
    mobile: '8528458256',
    summary: 'Food Business: Prayag Sweets',
    whatsappMessage: 'FSSAI request',
    documents: [],
    ownerId: 'uid_abc_123',
    ownerEmail: 'pccafe.ald@gmail.com',
  });
  assert.equal(udyam.serviceId, 'aadhaar-udyam');
  assert.equal(food.serviceId, 'food-license');
});
