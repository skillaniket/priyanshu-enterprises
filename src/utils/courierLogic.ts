import {
  CourierRateRow,
  CourierServiceType,
  CourierShipment,
  CourierZone,
  ServiceFeeConfig,
} from '../types/portal';

export type { CourierRateRow };

export const COURIER_ZONES: { id: CourierZone; label: string; description: string }[] = [
  { id: 'local', label: 'Local City', description: 'Same city / district pin codes' },
  { id: 'within-state', label: 'Within State', description: 'Same state (UP / Regional)' },
  { id: 'metro', label: 'Metro Cities', description: 'Delhi, Mumbai, Bengaluru, Kolkata, Chennai, Hyderabad' },
  { id: 'rest-of-india', label: 'Rest of India', description: 'All other domestic pin codes' },
  { id: 'north-east-jk', label: 'North East & J&K', description: 'NE states, J&K, Ladakh, Islands' },
];

export const COURIER_RATE_MATRIX: CourierRateRow[] = [
  {
    serviceType: 'dtdc-courier',
    serviceLabel: 'DTDC Courier',
    carrierBadge: 'DTDC Express / Lite',
    deliveryEta: '2–3 Working Days',
    ratesByWeight: {
      upTo50g: 55,
      upTo200g: 75,
      upTo500g: 105,
      upTo1000g: 150,
      extraPer500g: 42,
    },
    zoneMultipliers: {
      local: 0.72,
      'within-state': 0.88,
      metro: 1.0,
      'rest-of-india': 1.18,
      'north-east-jk': 1.4,
    },
  },
  {
    serviceType: 'dtdc-economy',
    serviceLabel: 'DTDC Economy Parcel',
    carrierBadge: 'DTDC Surface',
    deliveryEta: '4–6 Working Days',
    ratesByWeight: {
      upTo50g: 40,
      upTo200g: 58,
      upTo500g: 80,
      upTo1000g: 115,
      extraPer500g: 34,
    },
    zoneMultipliers: {
      local: 0.8,
      'within-state': 0.9,
      metro: 1.0,
      'rest-of-india': 1.15,
      'north-east-jk': 1.3,
    },
  },
  {
    serviceType: 'document-envelope',
    serviceLabel: 'Express Document Envelope',
    carrierBadge: 'DTDC / Trackon',
    deliveryEta: '1–3 Working Days',
    ratesByWeight: {
      upTo50g: 60,
      upTo200g: 80,
      upTo500g: 110,
      upTo1000g: 160,
      extraPer500g: 45,
    },
    zoneMultipliers: {
      local: 0.7,
      'within-state': 0.85,
      metro: 1.0,
      'rest-of-india': 1.2,
      'north-east-jk': 1.45,
    },
  },
  {
    serviceType: 'express-air',
    serviceLabel: 'Priority Air Courier',
    carrierBadge: 'Blue Dart / Delhivery',
    deliveryEta: '24–48 Hours (Metro)',
    ratesByWeight: {
      upTo50g: 95,
      upTo200g: 125,
      upTo500g: 165,
      upTo1000g: 240,
      extraPer500g: 85,
    },
    zoneMultipliers: {
      local: 0.75,
      'within-state': 0.9,
      metro: 1.0,
      'rest-of-india': 1.25,
      'north-east-jk': 1.5,
    },
  },
  {
    serviceType: 'surface-cargo',
    serviceLabel: 'Surface Economy Parcel',
    carrierBadge: 'Delhivery / DTDC Surface',
    deliveryEta: '5–8 Working Days',
    ratesByWeight: {
      upTo50g: 50,
      upTo200g: 65,
      upTo500g: 85,
      upTo1000g: 120,
      extraPer500g: 40,
    },
    zoneMultipliers: {
      local: 0.8,
      'within-state': 0.9,
      metro: 1.0,
      'rest-of-india': 1.15,
      'north-east-jk': 1.35,
    },
  },
];

export interface RateCalculationResult {
  serviceLabel: string;
  carrierBadge: string;
  deliveryEta: string;
  baseFreight: number;
  packingHandling: number;
  gstAmount: number;
  totalAmount: number;
}

export function calculateCourierRate(
  serviceType: CourierServiceType,
  weightGrams: number,
  zone: CourierZone,
  customRateMatrix: CourierRateRow[] = COURIER_RATE_MATRIX
): RateCalculationResult {
  const sourceMatrix = customRateMatrix.length > 0 ? customRateMatrix : COURIER_RATE_MATRIX;
  const row = sourceMatrix.find((r) => r.serviceType === serviceType) ?? sourceMatrix[0];
  const safeWeight = Math.max(1, Math.round(weightGrams));

  let rawWeightPrice = row.ratesByWeight.upTo50g;
  if (safeWeight <= 50) {
    rawWeightPrice = row.ratesByWeight.upTo50g;
  } else if (safeWeight <= 200) {
    rawWeightPrice = row.ratesByWeight.upTo200g;
  } else if (safeWeight <= 500) {
    rawWeightPrice = row.ratesByWeight.upTo500g;
  } else if (safeWeight <= 1000) {
    rawWeightPrice = row.ratesByWeight.upTo1000g;
  } else {
    const extraBlocks = Math.ceil((safeWeight - 1000) / 500);
    rawWeightPrice = row.ratesByWeight.upTo1000g + extraBlocks * row.ratesByWeight.extraPer500g;
  }

  const multiplier = row.zoneMultipliers[zone] ?? 1;
  const baseFreight = Math.round(rawWeightPrice * multiplier);
  const packingHandling = safeWeight > 500 ? 20 : 10;
  const gstAmount = Math.round((baseFreight + packingHandling) * 0.18);
  const totalAmount = baseFreight + packingHandling + gstAmount;

  return {
    serviceLabel: row.serviceLabel,
    carrierBadge: row.carrierBadge,
    deliveryEta: row.deliveryEta,
    baseFreight,
    packingHandling,
    gstAmount,
    totalAmount,
  };
}

function clampIntRate(val: unknown, fallback: number, min = 1, max = 100000): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

function clampMultiplier(val: unknown, fallback: number): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.round(Math.min(10, Math.max(0.1, n)) * 100) / 100;
}

export function sanitizeCourierRates(rows: Partial<CourierRateRow>[] = []): CourierRateRow[] {
  return COURIER_RATE_MATRIX.map((def) => {
    const match = rows.find((r) => r?.serviceType === def.serviceType);
    if (!match) {
      return {
        ...def,
        ratesByWeight: { ...def.ratesByWeight },
        zoneMultipliers: { ...def.zoneMultipliers },
      };
    }
    const rawLabel = (match.serviceLabel ?? def.serviceLabel).trim().slice(0, 80);
    const rawBadge = (match.carrierBadge ?? def.carrierBadge).trim().slice(0, 80);
    return {
      serviceType: def.serviceType,
      serviceLabel:
        rawLabel && !/india\s*post/i.test(rawLabel) ? rawLabel : def.serviceLabel,
      carrierBadge:
        rawBadge && !/india\s*post/i.test(rawBadge) ? rawBadge : def.carrierBadge,
      deliveryEta: (match.deliveryEta ?? def.deliveryEta).trim().slice(0, 60) || def.deliveryEta,
      ratesByWeight: {
        upTo50g: clampIntRate(match.ratesByWeight?.upTo50g, def.ratesByWeight.upTo50g),
        upTo200g: clampIntRate(match.ratesByWeight?.upTo200g, def.ratesByWeight.upTo200g),
        upTo500g: clampIntRate(match.ratesByWeight?.upTo500g, def.ratesByWeight.upTo500g),
        upTo1000g: clampIntRate(match.ratesByWeight?.upTo1000g, def.ratesByWeight.upTo1000g),
        extraPer500g: clampIntRate(match.ratesByWeight?.extraPer500g, def.ratesByWeight.extraPer500g),
      },
      zoneMultipliers: {
        local: clampMultiplier(match.zoneMultipliers?.local, def.zoneMultipliers.local),
        'within-state': clampMultiplier(
          match.zoneMultipliers?.['within-state'],
          def.zoneMultipliers['within-state']
        ),
        metro: clampMultiplier(match.zoneMultipliers?.metro, def.zoneMultipliers.metro),
        'rest-of-india': clampMultiplier(
          match.zoneMultipliers?.['rest-of-india'],
          def.zoneMultipliers['rest-of-india']
        ),
        'north-east-jk': clampMultiplier(
          match.zoneMultipliers?.['north-east-jk'],
          def.zoneMultipliers['north-east-jk']
        ),
      },
    };
  });
}

export function mergeServiceDefinitions<
  T extends { id: ServiceFeeConfig['id']; govtAndServiceFee: string; processingTime: string }
>(baseServices: T[], overrides: ServiceFeeConfig[] = []): T[] {
  if (!overrides || overrides.length === 0) return baseServices;
  return baseServices.map((svc) => {
    const ov = overrides.find((o) => o.id === svc.id);
    if (!ov) return svc;
    return {
      ...svc,
      govtAndServiceFee: ov.govtAndServiceFee.trim().slice(0, 120) || svc.govtAndServiceFee,
      processingTime: ov.processingTime.trim().slice(0, 100) || svc.processingTime,
    };
  });
}

export const SEEDED_SHIPMENTS: CourierShipment[] = [
  {
    trackingId: 'PE10045821IN',
    carrier: 'DTDC Courier',
    serviceName: 'DTDC Express / Lite',
    senderName: 'Priyanshu Enterprises (Rajesh Verma)',
    receiverName: 'Ankit Sharma',
    originCity: 'Prayagraj, UP (211002)',
    destinationCity: 'New Delhi, DL (110001)',
    destinationPin: '110001',
    weightGrams: 240,
    bookedDate: '07 Dec 2026',
    expectedDelivery: '10 Dec 2026',
    currentStatus: 'Out for Delivery',
    milestones: [
      {
        timestamp: '07 Dec 2026, 11:15 AM',
        location: 'Priyanshu Enterprises Desk, Prayagraj',
        status: 'Consignment Booked',
        detail: 'Scanned, weighed (240g), and handed over for DTDC Courier dispatch.',
        completed: true,
      },
      {
        timestamp: '07 Dec 2026, 06:40 PM',
        location: 'DTDC Prayagraj Hub',
        status: 'Dispatched from Origin Hub',
        detail: 'Manifested and routed to New Delhi DTDC sorting hub.',
        completed: true,
      },
      {
        timestamp: '08 Dec 2026, 09:20 PM',
        location: 'New Delhi DTDC Super Hub',
        status: 'In Transit — Arrived at Destination Hub',
        detail: 'Sorted for Connaught Place DTDC Delivery Branch.',
        completed: true,
      },
      {
        timestamp: '09 Dec 2026, 08:45 AM',
        location: 'Connaught Place Branch (110001)',
        status: 'Out for Delivery',
        detail: 'Assigned to DTDC delivery executive.',
        completed: true,
      },
    ],
  },
  {
    trackingId: 'PE20981144IN',
    carrier: 'Blue Dart Air Express',
    serviceName: 'Priority Air Courier',
    senderName: 'Priyanshu Enterprises (Meena Gupta)',
    receiverName: 'Saurabh Mishra',
    originCity: 'Prayagraj, UP (211002)',
    destinationCity: 'Mumbai, MH (400001)',
    destinationPin: '400001',
    weightGrams: 480,
    bookedDate: '06 Dec 2026',
    expectedDelivery: '08 Dec 2026',
    currentStatus: 'Delivered',
    milestones: [
      {
        timestamp: '06 Dec 2026, 02:30 PM',
        location: 'Priyanshu Enterprises Desk, Prayagraj',
        status: 'Booked & Manifested',
        detail: 'Express legal document envelope sealed and manifested.',
        completed: true,
      },
      {
        timestamp: '06 Dec 2026, 08:10 PM',
        location: 'Lucknow Air Hub',
        status: 'Air Uplift Completed',
        detail: 'Flight departed for Mumbai CSMIA Cargo Terminal.',
        completed: true,
      },
      {
        timestamp: '07 Dec 2026, 11:00 AM',
        location: 'Fort Service Center, Mumbai',
        status: 'Out for Delivery',
        detail: 'Courier executive en route to receiver address.',
        completed: true,
      },
      {
        timestamp: '07 Dec 2026, 03:18 PM',
        location: 'Fort, Mumbai (400001)',
        status: 'Delivered',
        detail: 'Signed by Saurabh Mishra (OTP verified).',
        completed: true,
      },
    ],
  },
  {
    trackingId: 'PE77431009IN',
    carrier: 'DTDC Economy Parcel',
    serviceName: 'DTDC Surface',
    senderName: 'Priyanshu Enterprises (Vikash Tiwari)',
    receiverName: 'Neha Singh',
    originCity: 'Prayagraj, UP (211002)',
    destinationCity: 'Lucknow, UP (226001)',
    destinationPin: '226001',
    weightGrams: 1200,
    bookedDate: '08 Dec 2026',
    expectedDelivery: '11 Dec 2026',
    currentStatus: 'In Transit',
    milestones: [
      {
        timestamp: '08 Dec 2026, 04:05 PM',
        location: 'Priyanshu Enterprises Desk, Prayagraj',
        status: 'Booked at Counter',
        detail: 'Parcel sealed (1,200g) and DTDC docket receipt issued.',
        completed: true,
      },
      {
        timestamp: '09 Dec 2026, 07:30 AM',
        location: 'DTDC Prayagraj Hub',
        status: 'In Transit to Lucknow',
        detail: 'Dispatched via DTDC surface linehaul to Lucknow Hub.',
        completed: true,
      },
      {
        timestamp: 'Expected 11 Dec 2026',
        location: 'Hazratganj Branch, Lucknow (226001)',
        status: 'Delivery Scheduled',
        detail: 'Pending arrival scan at destination DTDC branch.',
        completed: false,
      },
    ],
  },
  {
    trackingId: 'PE45882109IN',
    carrier: 'DTDC Express / Lite',
    serviceName: 'DTDC Courier',
    senderName: 'Priyanshu Enterprises (Amit Patel)',
    receiverName: 'Rohan Srivastava',
    originCity: 'Prayagraj, UP (211002)',
    destinationCity: 'Bengaluru, KA (560001)',
    destinationPin: '560001',
    weightGrams: 350,
    bookedDate: '08 Dec 2026',
    expectedDelivery: '11 Dec 2026',
    currentStatus: 'In Transit',
    milestones: [
      {
        timestamp: '08 Dec 2026, 01:20 PM',
        location: 'Priyanshu Enterprises Desk, Prayagraj',
        status: 'Consignment Booked (DTDC)',
        detail: 'Airway bill generated and parcel sealed (350g) for DTDC dispatch.',
        completed: true,
      },
      {
        timestamp: '09 Dec 2026, 05:15 AM',
        location: 'DTDC Varanasi / Lucknow Hub',
        status: 'Dispatched via DTDC Linehaul',
        detail: 'Manifested and routed to Bengaluru Super Hub.',
        completed: true,
      },
      {
        timestamp: 'Expected 11 Dec 2026',
        location: 'MG Road Branch, Bengaluru (560001)',
        status: 'Delivery Scheduled',
        detail: 'Pending arrival scan at destination DTDC branch.',
        completed: false,
      },
    ],
  },
];

export function lookupTracking(
  rawTrackingId: string,
  bookedShipments: CourierShipment[] = []
): CourierShipment | null {
  const cleaned = rawTrackingId.trim().toUpperCase();
  if (!cleaned) return null;
  const all = [...bookedShipments, ...SEEDED_SHIPMENTS];
  return all.find((s) => s.trackingId.toUpperCase() === cleaned) ?? null;
}

export interface CourierBookingInput {
  senderName: string;
  senderMobile: string;
  receiverName: string;
  receiverMobile: string;
  destinationCity: string;
  destinationPin: string;
  serviceType: CourierServiceType;
  zone: CourierZone;
  weightGrams: number;
  parcelContents: string;
}

export function validateCourierBooking(input: CourierBookingInput): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!input.senderName.trim()) errors.senderName = 'Sender full name is required';
  if (!/^[6-9]\d{9}$/.test(input.senderMobile.trim())) {
    errors.senderMobile = 'Enter a valid 10-digit Indian mobile number';
  }
  if (!input.receiverName.trim()) errors.receiverName = 'Receiver full name is required';
  if (!/^[6-9]\d{9}$/.test(input.receiverMobile.trim())) {
    errors.receiverMobile = 'Enter a valid 10-digit receiver mobile number';
  }
  if (!input.destinationCity.trim()) errors.destinationCity = 'Destination city is required';
  if (!/^\d{6}$/.test(input.destinationPin.trim())) {
    errors.destinationPin = 'Enter a valid 6-digit PIN code';
  }
  if (!Number.isFinite(input.weightGrams) || input.weightGrams < 10) {
    errors.weightGrams = 'Weight must be at least 10 grams';
  }
  if (!input.parcelContents.trim()) {
    errors.parcelContents = 'Describe parcel contents (e.g., Documents, Clothes, Books)';
  }
  return errors;
}

export function buildCourierWhatsAppMessage(
  input: CourierBookingInput,
  rate: RateCalculationResult,
  trackingId: string
): string {
  return [
    `*PRIYANSHU ENTERPRISES — COURIER BOOKING*`,
    `Tracking ID: ${trackingId}`,
    `Service: ${rate.serviceLabel} (${rate.carrierBadge})`,
    `Sender: ${input.senderName.trim()} (${input.senderMobile.trim()})`,
    `Receiver: ${input.receiverName.trim()} (${input.receiverMobile.trim()})`,
    `Destination: ${input.destinationCity.trim()} - PIN ${input.destinationPin.trim()}`,
    `Weight: ${input.weightGrams}g | Contents: ${input.parcelContents.trim()}`,
    `Estimated Total: Rs. ${rate.totalAmount} (incl. packing & GST)`,
    `ETA: ${rate.deliveryEta}`,
    `Please confirm pickup/drop slot at Priyanshu Enterprises.`,
  ].join('\n');
}

export function buildWhatsAppUrl(phoneDigits: string, message: string): string {
  const cleanPhone = phoneDigits.replace(/\D/g, '');
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
}
