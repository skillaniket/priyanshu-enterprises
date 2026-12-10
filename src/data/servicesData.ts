import { OnlineServiceId } from '../types/portal';

export interface ServiceDefinition {
  id: OnlineServiceId;
  number: string;
  title: string;
  shortTitle: string;
  subtitle: string;
  formCode: string;
  processingTime: string;
  govtAndServiceFee: string;
  pdfUrl?: string;
  pdfLabel?: string;
  description: string;
  requiredDocuments: {
    category: string;
    items: string[];
  }[];
  uploadSlots: {
    key: string;
    label: string;
    required: boolean;
    accept: string;
  }[];
}

export const CAFE_CONTACT = {
  brandName: 'Priyanshu Enterprises',
  tagline: 'Online Services & Courier Solutions',
  phoneDisplay: '+91 85284 58256',
  whatsappNumber: '918528458256',
  email: 'pccafe.ald@gmail.com',
  address: 'University Road, Near Prayag Pustak Bhawan, Prayagraj, Uttar Pradesh — 211002',
  hours: 'Monday – Saturday: 9:00 AM to 8:30 PM · Sunday: 10:00 AM to 4:00 PM',
  googleMapsShareUrl: 'https://share.google/cD6F7QYYXorKr3Vko',
};

export const ONLINE_SERVICES: ServiceDefinition[] = [
  {
    id: 'new-pan',
    number: '01',
    title: 'New PAN Card Application',
    shortTitle: 'New PAN Card',
    subtitle: 'Form No. 93 [See rule 158] — Allotment of Permanent Account Number for Indian Citizens',
    formCode: 'FORM NO. 93',
    processingTime: '7–12 Working Days (Physical + e-PAN)',
    govtAndServiceFee: 'Rs. 107 Govt Fee + Rs. 93 Facilitation',
    pdfUrl: '/assets/aistudio/PAN_CARD_FORM_5bc51e28.pdf',
    pdfLabel: 'View Official Form No. 93 PDF',
    description:
      'Complete digital and physical PAN allotment assistance strictly following Form No. 93 (Parts A–G) with dual 4.5 cm × 3.5 cm photo slots, AO code mapping, and verified document upload.',
    requiredDocuments: [
      {
        category: 'Proof of Identity (Select Any One)',
        items: [
          'Aadhaar Card issued by UIDAI',
          'Voter ID Card (EPIC)',
          'Passport (valid Indian passport)',
          'Driving Licence',
          'Ration Card having photograph of applicant',
          'Arm’s Licence or Central/State Govt Photo ID Card',
        ],
      },
      {
        category: 'Proof of Address (Select Any One)',
        items: [
          'Aadhaar Card / Electricity or Water Bill (under 3 months)',
          'Bank Account Statement or Passbook (under 3 months)',
          'Voter ID Card / Passport / Driving Licence',
          'Post Office Savings Bank Passbook',
          'Domicile Certificate issued by the Government',
        ],
      },
      {
        category: 'Proof of Date of Birth (Select Any One)',
        items: [
          'Birth Certificate issued by Municipal Authority',
          'Matriculation / 10th Marksheet or Certificate',
          'Aadhaar Card / Passport / Driving Licence',
          'Marriage Certificate issued by Registrar of Marriages',
        ],
      },
      {
        category: 'Photographs & Signature',
        items: [
          '2 Recent Colour Photographs (4.5 cm × 3.5 cm, white background)',
          'Applicant Signature / Left Hand Thumb Impression across left photo & declaration box',
        ],
      },
    ],
    uploadSlots: [
      { key: 'photo_left', label: 'Applicant Photograph (4.5 × 3.5 cm)', required: true, accept: 'image/*' },
      { key: 'signature', label: 'Signature / Left Thumb Impression', required: true, accept: 'image/*' },
      { key: 'poi', label: 'Proof of Identity (e.g., Aadhaar Front/Back)', required: true, accept: '.pdf,image/*' },
      { key: 'poa', label: 'Proof of Address (if different from POI)', required: false, accept: '.pdf,image/*' },
      { key: 'dob', label: 'Proof of Date of Birth (10th / Birth Cert)', required: true, accept: '.pdf,image/*' },
    ],
  },
  {
    id: 'pan-correction',
    number: '02',
    title: 'PAN Card Correction / Reprint',
    shortTitle: 'PAN Correction',
    subtitle: 'Form PAN CR-01 — Request for Changes or Correction in PAN Data (For an Individual)',
    formCode: 'PAN CR-01',
    processingTime: '10–15 Working Days',
    govtAndServiceFee: 'Rs. 107 Govt Fee + Rs. 93 Facilitation',
    pdfUrl: '/assets/aistudio/CRECTION_c065984d.pdf',
    pdfLabel: 'View Official PAN CR-01 Correction PDF',
    description:
      'Update Name, Father/Mother Name, Date of Birth, Gender, Address, Photo, Signature, or Contact Details using the exact PAN CR-01 tick-box structure with supporting change proofs.',
    requiredDocuments: [
      {
        category: 'Mandatory Existing PAN Proof',
        items: [
          'Copy of Existing PAN Card / PAN Allotment Letter',
          'Aadhaar Card (for demographic & e-KYC verification)',
        ],
      },
      {
        category: 'Proof of Identity & Address',
        items: [
          'Aadhaar Card / Passport / Voter ID / Driving Licence',
          'Latest Bank Passbook / Utility Bill (under 3 months)',
        ],
      },
      {
        category: 'Documentary Proof in Support of Requested Changes',
        items: [
          'For Name Change: Gazette Notification / Marriage Certificate / Passport / 10th Certificate',
          'For Father Name Correction: 10th Marksheet, Birth Certificate, or Passport',
          'For Date of Birth Correction: Birth Certificate, Matriculation Certificate, or Aadhaar Card',
        ],
      },
      {
        category: 'Photographs & Signature',
        items: [
          '2 Recent Colour Photographs (4.5 cm × 3.5 cm)',
          'Fresh Signature / Left Thumb Impression',
        ],
      },
    ],
    uploadSlots: [
      { key: 'photo_left', label: 'New Photograph (4.5 × 3.5 cm)', required: true, accept: 'image/*' },
      { key: 'signature', label: 'New Signature / Thumb Impression', required: true, accept: 'image/*' },
      { key: 'pan_copy', label: 'Copy of Existing PAN Card', required: true, accept: '.pdf,image/*' },
      { key: 'poi_poa', label: 'Aadhaar / Identity & Address Proof', required: true, accept: '.pdf,image/*' },
      { key: 'change_proof', label: 'Documentary Proof of Requested Change', required: true, accept: '.pdf,image/*' },
    ],
  },
  {
    id: 'instant-epan',
    number: '03',
    title: 'Instant e-PAN (Aadhaar Based)',
    shortTitle: 'Instant e-PAN',
    subtitle: 'Paperless Aadhaar e-KYC allotment & instant downloadable digital PAN PDF',
    formCode: 'E-PAN EXPRESS',
    processingTime: '15–30 Minutes (Same Day)',
    govtAndServiceFee: 'Rs. 50 Service Facilitation',
    description:
      'Fast-track Aadhaar OTP verification to generate an official e-PAN PDF immediately, plus optional PVC smart-card printing at our center.',
    requiredDocuments: [
      {
        category: 'Mandatory Prerequisites',
        items: [
          'Valid 12-digit Aadhaar Number (never allotted a PAN before)',
          'Active Mobile Number linked with Aadhaar for OTP verification',
          'Complete Date of Birth (DD/MM/YYYY) printed on Aadhaar',
        ],
      },
    ],
    uploadSlots: [
      { key: 'aadhaar_doc', label: 'Aadhaar Card (Front & Back)', required: true, accept: '.pdf,image/*' },
      { key: 'photo_optional', label: 'Passport Photo (for PVC Print)', required: false, accept: 'image/*' },
    ],
  },
  {
    id: 'pan-aadhaar-link',
    number: '04',
    title: 'PAN – Aadhaar Link & Status Check',
    shortTitle: 'PAN–Aadhaar Link',
    subtitle: 'Mandatory Income Tax Portal linking, challan payment & demographic mismatch check',
    formCode: 'SEC 139AA LINK',
    processingTime: '24–72 Hours Verification',
    govtAndServiceFee: 'Govt Challan (as applicable) + Rs. 100 Service',
    description:
      'Link an operative or inoperative PAN with Aadhaar, pay the prescribed e-Pay Tax challan, and resolve minor name/DOB mismatches before submission.',
    requiredDocuments: [
      {
        category: 'Required Documents',
        items: [
          'Copy of PAN Card (10-digit alphanumeric PAN)',
          'Copy of Aadhaar Card (12-digit UID)',
          'Active Mobile Number for Income Tax Portal OTP',
          'Previous Payment Challan Receipt (if already paid)',
        ],
      },
    ],
    uploadSlots: [
      { key: 'pan_copy', label: 'PAN Card Copy', required: true, accept: '.pdf,image/*' },
      { key: 'aadhaar_copy', label: 'Aadhaar Card Copy', required: true, accept: '.pdf,image/*' },
      { key: 'challan_copy', label: 'Challan Receipt (if already paid)', required: false, accept: '.pdf,image/*' },
    ],
  },
  {
    id: 'itr',
    number: '05',
    title: 'Income Tax Return (ITR) Filing',
    shortTitle: 'ITR Filing',
    subtitle: 'ITR-1, ITR-2, ITR-3 & ITR-4 filing with AIS/TIS reconciliation & e-Verification',
    formCode: 'ITR AY 2026-27',
    processingTime: '1–2 Working Days',
    govtAndServiceFee: 'Starting Rs. 499 (Salaried / Business)',
    description:
      'Accurate computation of salary, business turnover (44AD/44ADA), bank interest, and TDS refund claims with downloadable ITR-V acknowledgement.',
    requiredDocuments: [
      {
        category: 'Core Tax & Identity Records',
        items: [
          'PAN Card & Aadhaar Card (linked for e-Verification)',
          'Form 16 (Part A & Part B) from Employer (for Salaried)',
          'All Active Bank Account Statements (1st April to 31st March)',
          'AIS / 26AS Summary & TDS Certificates (Form 16A)',
          'Investment & Deduction Proofs (80C, 80D, Home Loan Interest)',
          'Business Sales/Purchase Summary (for ITR-3 / ITR-4)',
        ],
      },
    ],
    uploadSlots: [
      { key: 'pan_aadhaar', label: 'PAN & Aadhaar Copy', required: true, accept: '.pdf,image/*' },
      { key: 'form16', label: 'Form 16 / Income Summary', required: false, accept: '.pdf,image/*' },
      { key: 'bank_stmt', label: 'Annual Bank Statement (PDF)', required: true, accept: '.pdf,image/*' },
      { key: 'tax_proofs', label: 'Deduction / Loan / Capital Gain Proofs', required: false, accept: '.pdf,image/*' },
    ],
  },
  {
    id: 'gst',
    number: '06',
    title: 'GST Registration & Monthly Returns',
    shortTitle: 'GST Services',
    subtitle: 'New GSTIN Registration, GSTR-1, GSTR-3B Monthly/Quarterly Filing & Amendments',
    formCode: 'GST REG / GSTR',
    processingTime: '3–7 Working Days (Registration) / Same Day (Return)',
    govtAndServiceFee: 'Rs. 999 New Reg · Rs. 399/mo Return Filing',
    description:
      'End-to-end GST portal registration for proprietors, partnerships, and firms along with timely monthly GSTR-1 / GSTR-3B return filing and e-Way Bill support.',
    requiredDocuments: [
      {
        category: 'Proprietor / Business Documents',
        items: [
          'PAN Card & Aadhaar Card of Proprietor / Partners',
          'Passport-size Photograph of Applicant',
          'Business Address Proof: Electricity Bill + Rent Agreement / NOC / Property Tax Receipt',
          'Cancelled Cheque or Bank Passbook Front Page',
          'Sales & Purchase Invoices / Excel Sheet (for GSTR Filing)',
        ],
      },
    ],
    uploadSlots: [
      { key: 'owner_kyc', label: 'Proprietor PAN, Aadhaar & Photo', required: true, accept: '.pdf,image/*' },
      { key: 'address_proof', label: 'Electricity Bill + Rent Agreement / NOC', required: true, accept: '.pdf,image/*' },
      { key: 'bank_proof', label: 'Cancelled Cheque / Bank Passbook', required: true, accept: '.pdf,image/*' },
      { key: 'invoices', label: 'Sales / Purchase Invoices (for Filing)', required: false, accept: '.pdf,.xlsx,.csv,image/*' },
    ],
  },
  {
    id: 'aadhaar-udyam',
    number: '07',
    title: 'Udyam (Aadhaar) MSME Registration',
    shortTitle: 'Aadhaar Udyam',
    subtitle: 'Ministry of MSME Udyam Portal Registration (Aadhaar & PAN Linked Enterprise Certificate)',
    formCode: 'UDYAM MSME',
    processingTime: 'Same Day – 24 Hours',
    govtAndServiceFee: 'Govt Fee Free · Rs. 199 Facilitation',
    description:
      'Official Aadhaar-based Udyam MSME registration for shops, traders, freelancers, and small enterprises with NIC activity code mapping and instant digital certificate.',
    requiredDocuments: [
      {
        category: 'Mandatory Identity & Enterprise Proofs',
        items: [
          'Aadhaar Card of Proprietor / Partner / Director (mobile linked for Aadhaar OTP)',
          'PAN Card of Proprietor / Firm / Company',
          'Active Bank Account Number & IFSC Code of Enterprise',
          'Enterprise Name, Date of Commencement & Business Activity (Manufacturing / Trading / Services)',
          'Shop / Office Address Proof (Electricity Bill / Rent Agreement, if applicable)',
        ],
      },
    ],
    uploadSlots: [
      { key: 'aadhaar_doc', label: 'Aadhaar Card (Front & Back)', required: true, accept: '.pdf,image/*' },
      { key: 'pan_copy', label: 'PAN Card Copy', required: true, accept: '.pdf,image/*' },
      { key: 'bank_passbook', label: 'Bank Passbook / Cancelled Cheque', required: true, accept: '.pdf,image/*' },
      { key: 'shop_proof', label: 'Shop / Enterprise Address Proof (Optional)', required: false, accept: '.pdf,image/*' },
    ],
  },
  {
    id: 'food-license',
    number: '08',
    title: 'Food License (FSSAI) Registration',
    shortTitle: 'Food License',
    subtitle: 'FSSAI Basic Registration / State Food Licence (Form A / Form B) for Food Businesses',
    formCode: 'FSSAI FOOD',
    processingTime: '5–10 Working Days',
    govtAndServiceFee: 'Rs. 100/yr Govt Fee + Rs. 499 Facilitation',
    description:
      'Official FSSAI Food Safety Registration & State Licence for kirana stores, restaurants, cafes, dairy, sweet shops, and home food vendors.',
    requiredDocuments: [
      {
        category: 'Mandatory Food Business Proofs',
        items: [
          'Aadhaar Card & PAN Card of Food Business Operator (FBO)',
          'Recent Passport-size Colour Photograph of Applicant',
          'Shop / Premises Address Proof (Electricity Bill / Rent Agreement / NOC)',
          'Food Category List & Estimated Annual Turnover (Up to Rs. 12L / Above)',
          'FSSAI Declaration Form (prepared at Priyanshu Enterprises)',
        ],
      },
    ],
    uploadSlots: [
      { key: 'photo', label: 'Applicant Passport Photo', required: true, accept: 'image/*' },
      { key: 'aadhaar_pan', label: 'Aadhaar & PAN Card Copy', required: true, accept: '.pdf,image/*' },
      { key: 'shop_address', label: 'Shop Electricity Bill / Rent Agreement', required: true, accept: '.pdf,image/*' },
      { key: 'food_list', label: 'Product / Menu List (Optional)', required: false, accept: '.pdf,image/*' },
    ],
  },
];

export const PROOF_OPTIONS_POI = [
  'Aadhaar Card issued by UIDAI',
  'Voter Identity Card (EPIC)',
  'Passport',
  'Driving Licence',
  'Ration Card with Photograph',
  'Central / State Govt Photo ID Card',
];

export const PROOF_OPTIONS_POA = [
  'Aadhaar Card issued by UIDAI',
  'Electricity Bill (not older than 3 months)',
  'Water / Gas Connection Bill (under 3 months)',
  'Bank Account Statement / Passbook',
  'Voter Identity Card (EPIC)',
  'Passport / Driving Licence',
  'Domicile Certificate',
];

export const PROOF_OPTIONS_DOB = [
  'Birth Certificate issued by Municipal Authority',
  'Matriculation / 10th Marksheet or Certificate',
  'Aadhaar Card issued by UIDAI',
  'Passport',
  'Driving Licence',
  'Marriage Certificate',
];

export const PROOF_OPTIONS_CHANGE = [
  'Gazette Notification / Affidavit for Name Change',
  'Marriage Certificate',
  'Matriculation (10th) Certificate',
  'Birth Certificate',
  'Passport',
  'Aadhaar Card (with updated demographic details)',
];
