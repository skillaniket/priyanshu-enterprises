import { FileText, Printer } from 'lucide-react';
import React, { useState } from 'react';
import {
  PROOF_OPTIONS_CHANGE,
  PROOF_OPTIONS_DOB,
  PROOF_OPTIONS_POA,
  PROOF_OPTIONS_POI,
} from '../data/servicesData';
import { PanCorrectionFormData, UploadedDocument } from '../types/portal';
import { emptyAddress, validatePanCorrectionForm } from '../utils/formValidation';

interface PanCorrectionFormCR01Props {
  uploadedDocs: Record<string, UploadedDocument>;
  onSubmitSuccess: (data: PanCorrectionFormData) => void;
}

export function PanCorrectionFormCR01({
  uploadedDocs,
  onSubmitSuccess,
}: PanCorrectionFormCR01Props) {
  const [form, setForm] = useState<PanCorrectionFormData>({
    existingPan: '',
    aadhaarNumber: '',
    tickName: true,
    firstName: '',
    middleName: '',
    lastName: '',
    nameAsPerAadhaar: '',
    tickGender: false,
    gender: '',
    tickDob: false,
    dobDay: '',
    dobMonth: '',
    dobYear: '',
    tickAddress: false,
    addressType: 'Residence',
    address: emptyAddress(),
    tickPassport: false,
    passportNumber: '',
    tickTin: false,
    tinNumber: '',
    tickContact: true,
    countryCode: '+91',
    mobileNumber: '',
    emailId: '',
    countryIsdCode: '+91',
    areaStdCode: '',
    landlineNumber: '',
    tickFatherName: false,
    fatherFirstName: '',
    fatherMiddleName: '',
    fatherLastName: '',
    tickMotherName: false,
    motherFirstName: '',
    motherMiddleName: '',
    motherLastName: '',
    parentToPrint: 'Father',
    submittedIdentity: true,
    submittedAddress: true,
    submittedDob: true,
    submittedChangeProof: true,
    submittedPanCopy: true,
    proofOfIdentityType: PROOF_OPTIONS_POI[0],
    proofOfAddressType: PROOF_OPTIONS_POA[0],
    proofOfDobType: PROOF_OPTIONS_DOB[2],
    proofOfChangeType: PROOF_OPTIONS_CHANGE[0],
    verifierName: '',
    verifierCapacity: 'Self',
    declarationPlace: 'Prayagraj',
    declarationDate: new Date().toISOString().slice(0, 10),
    declarationAccepted: false,
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validatePanCorrectionForm(form);
    setErrors(errs);
    if (Object.keys(errs).length > 0) {
      const firstErrEl = document.querySelector('[data-form-error="true"]');
      firstErrEl?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    onSubmitSuccess(form);
  };

  const photoPreview = uploadedDocs['photo_left']?.dataUrl;
  const sigPreview = uploadedDocs['signature']?.dataUrl;

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="bg-white border-2 border-slate-800 rounded-xl overflow-hidden shadow-sm"
    >
      {/* Official Header matching CRECTION_c065984d.pdf (PAN CR-01) */}
      <div className="p-5 sm:p-7 border-b-2 border-slate-800 bg-slate-50/70">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5 pb-3 border-b border-slate-200 no-print">
          <a
            href="/assets/aistudio/CRECTION_c065984d.pdf"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-900 hover:underline"
          >
            <FileText className="w-4 h-4" />
            <span>Open Official PAN CR-01 Correction Blank PDF</span>
          </a>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print Form</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
          {/* Left Photo Box */}
          <div className="md:col-span-3 flex justify-center">
            <div className="w-32 h-36 border border-slate-700 bg-white flex flex-col items-center justify-center p-2 text-center overflow-hidden">
              {photoPreview ? (
                <img
                  src={photoPreview}
                  alt="Applicant photograph preview"
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-[10px] leading-snug text-slate-500">
                  Recent colour photograph (4.5 cm × 3.5 cm) with Sign / Left thumb impression
                  across photo
                </span>
              )}
            </div>
          </div>

          {/* Center Title + Existing PAN & Aadhaar Boxes */}
          <div className="md:col-span-6 space-y-3 text-center">
            <div>
              <p className="font-display text-lg font-bold text-slate-950">PAN CR-01</p>
              <p className="text-sm font-bold text-slate-900">
                Request For Changes Or Correction in PAN Data
              </p>
              <p className="text-xs font-semibold text-slate-700">[For an Individual]</p>
            </div>

            <div className="space-y-2 max-w-sm mx-auto text-left">
              <div>
                <label
                  htmlFor="cr01-existing-pan"
                  className="block text-[11px] font-bold text-slate-800 text-center bg-slate-200/80 py-1 border border-slate-400 border-b-0"
                >
                  Permanent Account Number (PAN) *
                </label>
                <input
                  id="cr01-existing-pan"
                  type="text"
                  maxLength={10}
                  value={form.existingPan}
                  onChange={(e) => setForm({ ...form, existingPan: e.target.value.toUpperCase() })}
                  placeholder="ABCDE1234F"
                  className="w-full px-3 py-2 text-center text-sm font-mono font-bold tracking-[0.2em] uppercase border border-slate-500 bg-white focus:outline-none focus:border-blue-900"
                />
                {errors.existingPan && (
                  <p data-form-error="true" className="text-xs text-red-700 mt-1 text-center">
                    {errors.existingPan}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="cr01-aadhaar"
                  className="block text-[11px] font-bold text-slate-800 text-center bg-slate-200/80 py-1 border border-slate-400 border-b-0"
                >
                  Aadhaar Number *
                </label>
                <input
                  id="cr01-aadhaar"
                  type="text"
                  maxLength={12}
                  value={form.aadhaarNumber}
                  onChange={(e) =>
                    setForm({ ...form, aadhaarNumber: e.target.value.replace(/\D/g, '') })
                  }
                  placeholder="123456789012"
                  className="w-full px-3 py-2 text-center text-sm font-mono tracking-[0.18em] border border-slate-500 bg-white focus:outline-none focus:border-blue-900"
                />
                {errors.aadhaarNumber && (
                  <p data-form-error="true" className="text-xs text-red-700 mt-1 text-center">
                    {errors.aadhaarNumber}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Right Photo Box */}
          <div className="md:col-span-3 flex justify-center">
            <div className="w-32 h-36 border border-slate-700 bg-white flex flex-col items-center justify-center p-2 text-center overflow-hidden">
              {photoPreview ? (
                <img
                  src={photoPreview}
                  alt="Applicant second photograph preview"
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-[10px] leading-snug text-slate-500">
                  Recent colour photograph of the applicant (4.5 cm × 3.5 cm)
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Instructions Note for Tick Boxes */}
      <div className="bg-amber-50 border-b border-amber-200 px-5 py-2.5 text-xs text-amber-950">
        Tick the box on the left of each field (1 to 9) where correction or update is requested.
        {errors.tickSelection && (
          <p data-form-error="true" className="font-semibold text-red-700 mt-1">
            {errors.tickSelection}
          </p>
        )}
      </div>

      {/* PART A - Personal Information with Tick Boxes */}
      <div className="bg-slate-100 border-b border-slate-400 px-5 py-2.5 flex items-center justify-between">
        <h3 className="font-display text-xs sm:text-sm font-bold text-slate-900 uppercase tracking-wide">
          PART A — Personal Information (Tick Box to Request Change)
        </h3>
        <span className="text-[11px] font-mono text-slate-600">Sr. No. 1 to 7</span>
      </div>

      <div className="divide-y divide-slate-200 text-sm">
        {/* 1. Name */}
        <div className="p-5 flex items-start gap-4">
          <label className="pt-0.5 flex items-center gap-1.5 text-xs font-bold text-slate-800 shrink-0 cursor-pointer">
            <input
              type="checkbox"
              checked={form.tickName}
              onChange={(e) => setForm({ ...form, tickName: e.target.checked })}
              aria-label="Tick to correct Name"
              className="w-4 h-4 accent-blue-900"
            />
            <span>1.</span>
          </label>
          <div className="flex-1 space-y-3">
            <p className="font-semibold text-slate-900">A. Name &amp; B. Name (as per Aadhaar)</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                placeholder="First Name"
                value={form.firstName}
                onChange={(e) => setForm({ ...form, firstName: e.target.value.toUpperCase() })}
                className="px-3 py-2 text-xs font-mono uppercase border border-slate-300 rounded"
              />
              <input
                type="text"
                placeholder="Middle Name"
                value={form.middleName}
                onChange={(e) => setForm({ ...form, middleName: e.target.value.toUpperCase() })}
                className="px-3 py-2 text-xs font-mono uppercase border border-slate-300 rounded"
              />
              <input
                type="text"
                placeholder="Last Name"
                value={form.lastName}
                onChange={(e) => setForm({ ...form, lastName: e.target.value.toUpperCase() })}
                className="px-3 py-2 text-xs font-mono uppercase border border-slate-300 rounded"
              />
            </div>
            {errors.firstName && (
              <p data-form-error="true" className="text-xs text-red-700">
                {errors.firstName}
              </p>
            )}
            <input
              type="text"
              placeholder="B. Name (as per Aadhaar)"
              value={form.nameAsPerAadhaar}
              onChange={(e) =>
                setForm({ ...form, nameAsPerAadhaar: e.target.value.toUpperCase() })
              }
              className="w-full px-3 py-2 text-xs font-mono uppercase border border-slate-300 rounded"
            />
          </div>
        </div>

        {/* 2. Gender */}
        <div className="p-5 flex items-start gap-4">
          <label className="pt-0.5 flex items-center gap-1.5 text-xs font-bold text-slate-800 shrink-0 cursor-pointer">
            <input
              type="checkbox"
              checked={form.tickGender}
              onChange={(e) => setForm({ ...form, tickGender: e.target.checked })}
              aria-label="Tick to correct Gender"
              className="w-4 h-4 accent-blue-900"
            />
            <span>2.</span>
          </label>
          <div className="flex-1 flex flex-wrap items-center gap-6">
            <span className="font-semibold text-slate-900 text-xs">Gender (select one)</span>
            {(['Male', 'Female', 'Transgender'] as const).map((g) => (
              <label key={g} className="inline-flex items-center gap-1.5 text-xs cursor-pointer">
                <input
                  type="radio"
                  name="cr01-gender"
                  checked={form.gender === g}
                  onChange={() => setForm({ ...form, gender: g, tickGender: true })}
                  className="accent-blue-900"
                />
                <span>{g}</span>
              </label>
            ))}
            {errors.gender && (
              <p data-form-error="true" className="text-xs text-red-700">
                {errors.gender}
              </p>
            )}
          </div>
        </div>

        {/* 3. Date of Birth */}
        <div className="p-5 flex items-start gap-4">
          <label className="pt-1 flex items-center gap-1.5 text-xs font-bold text-slate-800 shrink-0 cursor-pointer">
            <input
              type="checkbox"
              checked={form.tickDob}
              onChange={(e) => setForm({ ...form, tickDob: e.target.checked })}
              aria-label="Tick to correct Date of Birth"
              className="w-4 h-4 accent-blue-900"
            />
            <span>3.</span>
          </label>
          <div className="flex-1 flex flex-wrap items-center gap-4">
            <span className="font-semibold text-slate-900 text-xs">Date of Birth</span>
            <div className="flex items-center gap-2">
              <input
                type="text"
                maxLength={2}
                placeholder="DD"
                value={form.dobDay}
                onChange={(e) => setForm({ ...form, dobDay: e.target.value })}
                className="w-14 px-2 py-1.5 text-xs font-mono text-center border border-slate-300 rounded"
              />
              <input
                type="text"
                maxLength={2}
                placeholder="MM"
                value={form.dobMonth}
                onChange={(e) => setForm({ ...form, dobMonth: e.target.value })}
                className="w-14 px-2 py-1.5 text-xs font-mono text-center border border-slate-300 rounded"
              />
              <input
                type="text"
                maxLength={4}
                placeholder="YYYY"
                value={form.dobYear}
                onChange={(e) => setForm({ ...form, dobYear: e.target.value })}
                className="w-20 px-2 py-1.5 text-xs font-mono text-center border border-slate-300 rounded"
              />
            </div>
            {errors.dob && (
              <p data-form-error="true" className="text-xs text-red-700">
                {errors.dob}
              </p>
            )}
          </div>
        </div>

        {/* 4. Address */}
        <div className="p-5 flex items-start gap-4">
          <label className="pt-0.5 flex items-center gap-1.5 text-xs font-bold text-slate-800 shrink-0 cursor-pointer">
            <input
              type="checkbox"
              checked={form.tickAddress}
              onChange={(e) => setForm({ ...form, tickAddress: e.target.checked })}
              aria-label="Tick to correct Address"
              className="w-4 h-4 accent-blue-900"
            />
            <span>4.</span>
          </label>
          <div className="flex-1 space-y-3">
            <div className="flex flex-wrap items-center gap-5">
              <span className="font-semibold text-slate-900 text-xs">Address (select one)</span>
              {(['Residence', 'Office'] as const).map((t) => (
                <label key={t} className="inline-flex items-center gap-1.5 text-xs cursor-pointer">
                  <input
                    type="radio"
                    name="cr01-addr-type"
                    checked={form.addressType === t}
                    onChange={() => setForm({ ...form, addressType: t })}
                    className="accent-blue-900"
                  />
                  <span>{t}</span>
                </label>
              ))}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              <input
                type="text"
                placeholder="Flat / Door / Building"
                value={form.address.flatDoorBuilding}
                onChange={(e) =>
                  setForm({
                    ...form,
                    address: { ...form.address, flatDoorBuilding: e.target.value },
                  })
                }
                className="px-3 py-2 text-xs border border-slate-300 rounded"
              />
              <input
                type="text"
                placeholder="Road / Street / Block / Sector"
                value={form.address.roadStreetSector}
                onChange={(e) =>
                  setForm({
                    ...form,
                    address: { ...form.address, roadStreetSector: e.target.value },
                  })
                }
                className="px-3 py-2 text-xs border border-slate-300 rounded"
              />
              <input
                type="text"
                placeholder="Post Office"
                value={form.address.postOffice}
                onChange={(e) =>
                  setForm({ ...form, address: { ...form.address, postOffice: e.target.value } })
                }
                className="px-3 py-2 text-xs border border-slate-300 rounded"
              />
              <input
                type="text"
                placeholder="Area / Locality / Town / City"
                value={form.address.areaLocalityCity}
                onChange={(e) =>
                  setForm({
                    ...form,
                    address: { ...form.address, areaLocalityCity: e.target.value },
                  })
                }
                className="px-3 py-2 text-xs border border-slate-300 rounded"
              />
              <input
                type="text"
                placeholder="District"
                value={form.address.district}
                onChange={(e) =>
                  setForm({ ...form, address: { ...form.address, district: e.target.value } })
                }
                className="px-3 py-2 text-xs border border-slate-300 rounded"
              />
              <input
                type="text"
                placeholder="State / Union Territory"
                value={form.address.stateUT}
                onChange={(e) =>
                  setForm({ ...form, address: { ...form.address, stateUT: e.target.value } })
                }
                className="px-3 py-2 text-xs border border-slate-300 rounded"
              />
              <input
                type="text"
                placeholder="Country / Region"
                value={form.address.country}
                onChange={(e) =>
                  setForm({ ...form, address: { ...form.address, country: e.target.value } })
                }
                className="px-3 py-2 text-xs border border-slate-300 rounded"
              />
              <input
                type="text"
                maxLength={6}
                placeholder="PIN / ZIP CODE"
                value={form.address.pinCode}
                onChange={(e) =>
                  setForm({
                    ...form,
                    address: { ...form.address, pinCode: e.target.value.replace(/\D/g, '') },
                  })
                }
                className="px-3 py-2 text-xs font-mono border border-slate-300 rounded"
              />
            </div>
            {errors.addressPin && (
              <p data-form-error="true" className="text-xs text-red-700">
                {errors.addressPin}
              </p>
            )}
          </div>
        </div>

        {/* 5 & 6 Passport & TIN */}
        <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="flex items-start gap-3">
            <label className="pt-2 flex items-center gap-1.5 text-xs font-bold text-slate-800 shrink-0 cursor-pointer">
              <input
                type="checkbox"
                checked={form.tickPassport}
                onChange={(e) => setForm({ ...form, tickPassport: e.target.checked })}
                className="w-4 h-4 accent-blue-900"
              />
              <span>5.</span>
            </label>
            <div className="flex-1">
              <label htmlFor="cr01-passport" className="block text-xs font-semibold text-slate-800 mb-1">
                Passport Number
              </label>
              <input
                id="cr01-passport"
                type="text"
                value={form.passportNumber}
                onChange={(e) => setForm({ ...form, passportNumber: e.target.value.toUpperCase() })}
                placeholder="Passport Number (if updating)"
                className="w-full px-3 py-2 text-xs font-mono uppercase border border-slate-300 rounded"
              />
            </div>
          </div>

          <div className="flex items-start gap-3">
            <label className="pt-2 flex items-center gap-1.5 text-xs font-bold text-slate-800 shrink-0 cursor-pointer">
              <input
                type="checkbox"
                checked={form.tickTin}
                onChange={(e) => setForm({ ...form, tickTin: e.target.checked })}
                className="w-4 h-4 accent-blue-900"
              />
              <span>6.</span>
            </label>
            <div className="flex-1">
              <label htmlFor="cr01-tin" className="block text-xs font-semibold text-slate-800 mb-1">
                Taxpayer Identification Number (Country of Residence)
              </label>
              <input
                id="cr01-tin"
                type="text"
                value={form.tinNumber}
                onChange={(e) => setForm({ ...form, tinNumber: e.target.value })}
                placeholder="TIN (if applicable)"
                className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded"
              />
            </div>
          </div>
        </div>

        {/* 7. Contact Details */}
        <div className="p-5 flex items-start gap-4">
          <label className="pt-0.5 flex items-center gap-1.5 text-xs font-bold text-slate-800 shrink-0 cursor-pointer">
            <input
              type="checkbox"
              checked={form.tickContact}
              onChange={(e) => setForm({ ...form, tickContact: e.target.checked })}
              aria-label="Tick to update Contact Details"
              className="w-4 h-4 accent-blue-900"
            />
            <span>7.</span>
          </label>
          <div className="flex-1 space-y-3">
            <p className="font-semibold text-slate-900 text-xs">Contact Details</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label htmlFor="cr01-mobile" className="block text-[11px] text-slate-600 mb-1">
                  (i) Mobile Number (with +91)
                </label>
                <input
                  id="cr01-mobile"
                  type="tel"
                  maxLength={10}
                  value={form.mobileNumber}
                  onChange={(e) =>
                    setForm({ ...form, mobileNumber: e.target.value.replace(/\D/g, '') })
                  }
                  placeholder="10-digit mobile"
                  className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded"
                />
                {errors.mobileNumber && (
                  <p data-form-error="true" className="text-xs text-red-700 mt-1">
                    {errors.mobileNumber}
                  </p>
                )}
              </div>
              <div>
                <label htmlFor="cr01-email" className="block text-[11px] text-slate-600 mb-1">
                  (ii) Email ID
                </label>
                <input
                  id="cr01-email"
                  type="email"
                  value={form.emailId}
                  onChange={(e) => setForm({ ...form, emailId: e.target.value })}
                  placeholder="applicant@email.com"
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded"
                />
                {errors.emailId && (
                  <p data-form-error="true" className="text-xs text-red-700 mt-1">
                    {errors.emailId}
                  </p>
                )}
              </div>
              <div>
                <label htmlFor="cr01-landline" className="block text-[11px] text-slate-600 mb-1">
                  (iii) Landline with STD Code
                </label>
                <input
                  id="cr01-landline"
                  type="text"
                  value={form.landlineNumber}
                  onChange={(e) => setForm({ ...form, landlineNumber: e.target.value })}
                  placeholder="Optional"
                  className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* PART B - Details of Parents */}
      <div className="bg-slate-100 border-y border-slate-400 px-5 py-2.5">
        <h3 className="font-display text-xs sm:text-sm font-bold text-slate-900 uppercase tracking-wide">
          PART B — Details of Parents (Sr. No. 8 to 10)
        </h3>
      </div>

      <div className="p-5 sm:p-6 space-y-5">
        <div className="flex items-start gap-4">
          <label className="pt-1 flex items-center gap-1.5 text-xs font-bold text-slate-800 shrink-0 cursor-pointer">
            <input
              type="checkbox"
              checked={form.tickFatherName}
              onChange={(e) => setForm({ ...form, tickFatherName: e.target.checked })}
              aria-label="Tick to correct Father Name"
              className="w-4 h-4 accent-blue-900"
            />
            <span>8.</span>
          </label>
          <div className="flex-1 space-y-2">
            <p className="text-xs font-semibold text-slate-900">Father&apos;s Name</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                placeholder="Father's First Name"
                value={form.fatherFirstName}
                onChange={(e) =>
                  setForm({ ...form, fatherFirstName: e.target.value.toUpperCase() })
                }
                className="px-3 py-2 text-xs font-mono uppercase border border-slate-300 rounded"
              />
              <input
                type="text"
                placeholder="Father's Middle Name"
                value={form.fatherMiddleName}
                onChange={(e) =>
                  setForm({ ...form, fatherMiddleName: e.target.value.toUpperCase() })
                }
                className="px-3 py-2 text-xs font-mono uppercase border border-slate-300 rounded"
              />
              <input
                type="text"
                placeholder="Father's Last Name"
                value={form.fatherLastName}
                onChange={(e) =>
                  setForm({ ...form, fatherLastName: e.target.value.toUpperCase() })
                }
                className="px-3 py-2 text-xs font-mono uppercase border border-slate-300 rounded"
              />
            </div>
          </div>
        </div>

        <div className="flex items-start gap-4">
          <label className="pt-1 flex items-center gap-1.5 text-xs font-bold text-slate-800 shrink-0 cursor-pointer">
            <input
              type="checkbox"
              checked={form.tickMotherName}
              onChange={(e) => setForm({ ...form, tickMotherName: e.target.checked })}
              aria-label="Tick to correct Mother Name"
              className="w-4 h-4 accent-blue-900"
            />
            <span>9.</span>
          </label>
          <div className="flex-1 space-y-2">
            <p className="text-xs font-semibold text-slate-900">Mother&apos;s Name</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                placeholder="Mother's First Name"
                value={form.motherFirstName}
                onChange={(e) =>
                  setForm({ ...form, motherFirstName: e.target.value.toUpperCase() })
                }
                className="px-3 py-2 text-xs font-mono uppercase border border-slate-300 rounded"
              />
              <input
                type="text"
                placeholder="Mother's Middle Name"
                value={form.motherMiddleName}
                onChange={(e) =>
                  setForm({ ...form, motherMiddleName: e.target.value.toUpperCase() })
                }
                className="px-3 py-2 text-xs font-mono uppercase border border-slate-300 rounded"
              />
              <input
                type="text"
                placeholder="Mother's Last Name"
                value={form.motherLastName}
                onChange={(e) =>
                  setForm({ ...form, motherLastName: e.target.value.toUpperCase() })
                }
                className="px-3 py-2 text-xs font-mono uppercase border border-slate-300 rounded"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-xs pt-1">
          <span className="font-semibold text-slate-800">
            10. Name of parent to be printed on Permanent Account Number card (select one)
          </span>
          {(['Father', 'Mother'] as const).map((p) => (
            <label key={p} className="inline-flex items-center gap-1.5 cursor-pointer font-medium">
              <input
                type="radio"
                name="cr01-parent-print"
                checked={form.parentToPrint === p}
                onChange={() => setForm({ ...form, parentToPrint: p })}
                className="accent-blue-900"
              />
              <span>{p}</span>
            </label>
          ))}
        </div>
      </div>

      {/* PART C - Declaration & Documents */}
      <div className="bg-slate-100 border-y border-slate-400 px-5 py-2.5">
        <h3 className="font-display text-xs sm:text-sm font-bold text-slate-900 uppercase tracking-wide">
          PART C — Declaration &amp; Supporting Documents (Sr. No. 11)
        </h3>
      </div>
      <div className="p-5 sm:p-6 space-y-5">
        <div className="space-y-3">
          <p className="text-xs font-semibold text-slate-900">
            11. Documents submitted as Proof of Identity, Proof of Address, Proof of Date of Birth
            &amp; Proof of Change in support of proposed changes / corrections requested:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
            <label className="flex items-center gap-2 border border-slate-200 rounded-lg px-3 py-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.submittedIdentity}
                onChange={(e) => setForm({ ...form, submittedIdentity: e.target.checked })}
                className="accent-blue-900"
              />
              <span>(i) Proof of Identity</span>
            </label>
            <label className="flex items-center gap-2 border border-slate-200 rounded-lg px-3 py-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.submittedAddress}
                onChange={(e) => setForm({ ...form, submittedAddress: e.target.checked })}
                className="accent-blue-900"
              />
              <span>(ii) Proof of Address</span>
            </label>
            <label className="flex items-center gap-2 border border-slate-200 rounded-lg px-3 py-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.submittedDob}
                onChange={(e) => setForm({ ...form, submittedDob: e.target.checked })}
                className="accent-blue-900"
              />
              <span>(iii) Proof of Date of Birth</span>
            </label>
            <label className="flex items-center gap-2 border border-slate-200 rounded-lg px-3 py-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.submittedChangeProof}
                onChange={(e) => setForm({ ...form, submittedChangeProof: e.target.checked })}
                className="accent-blue-900"
              />
              <span>(iv) Documentary proof in support of changes</span>
            </label>
            <label className="flex items-center gap-2 border border-slate-200 rounded-lg px-3 py-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.submittedPanCopy}
                onChange={(e) => setForm({ ...form, submittedPanCopy: e.target.checked })}
                className="accent-blue-900"
              />
              <span>(v) Copy of PAN</span>
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
            <div>
              <label htmlFor="cr01-poi" className="block text-xs font-semibold text-slate-700 mb-1">
                Identity &amp; Address Document Selected
              </label>
              <select
                id="cr01-poi"
                value={form.proofOfIdentityType}
                onChange={(e) => setForm({ ...form, proofOfIdentityType: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded bg-white"
              >
                {PROOF_OPTIONS_POI.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="cr01-change" className="block text-xs font-semibold text-slate-700 mb-1">
                Supporting Change Proof Selected
              </label>
              <select
                id="cr01-change"
                value={form.proofOfChangeType}
                onChange={(e) => setForm({ ...form, proofOfChangeType: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded bg-white"
              >
                {PROOF_OPTIONS_CHANGE.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Verification & Declaration */}
        <div className="border border-slate-300 rounded-lg p-4 sm:p-5 bg-slate-50/70 space-y-4">
          <p className="text-xs font-bold text-center text-slate-900 uppercase">
            Verification &amp; Declaration
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label htmlFor="cr01-verifier" className="block font-semibold text-slate-700 mb-1">
                a. I (Applicant / Verifier Name) *
              </label>
              <input
                id="cr01-verifier"
                type="text"
                value={form.verifierName}
                onChange={(e) => setForm({ ...form, verifierName: e.target.value.toUpperCase() })}
                placeholder="FULL NAME"
                className="w-full px-3 py-2 font-mono uppercase border border-slate-300 rounded bg-white"
              />
              {errors.verifierName && (
                <p data-form-error="true" className="text-xs text-red-700 mt-1">
                  {errors.verifierName}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="cr01-capacity" className="block font-semibold text-slate-700 mb-1">
                In the capacity of
              </label>
              <select
                id="cr01-capacity"
                value={form.verifierCapacity}
                onChange={(e) =>
                  setForm({
                    ...form,
                    verifierCapacity: e.target.value as 'Self' | 'Representative Assessee',
                  })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded bg-white"
              >
                <option value="Self">Self</option>
                <option value="Representative Assessee">Representative Assessee</option>
              </select>
            </div>
          </div>

          <p className="text-xs text-slate-700 leading-relaxed">
            do hereby declare that what is stated above is true to the best of my knowledge and
            belief.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
            <div>
              <label htmlFor="cr01-place" className="block text-xs font-semibold text-slate-700 mb-1">
                Place *
              </label>
              <input
                id="cr01-place"
                type="text"
                value={form.declarationPlace}
                onChange={(e) => setForm({ ...form, declarationPlace: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded bg-white"
              />
              {errors.declarationPlace && (
                <p data-form-error="true" className="text-xs text-red-700 mt-1">
                  {errors.declarationPlace}
                </p>
              )}
            </div>
            <div>
              <label htmlFor="cr01-date" className="block text-xs font-semibold text-slate-700 mb-1">
                Date
              </label>
              <input
                id="cr01-date"
                type="date"
                value={form.declarationDate}
                onChange={(e) => setForm({ ...form, declarationDate: e.target.value })}
                className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded bg-white"
              />
            </div>
            <div className="border border-slate-400 bg-white h-16 flex items-center justify-center p-2 text-center">
              {sigPreview ? (
                <img
                  src={sigPreview}
                  alt="Applicant signature preview"
                  className="max-h-full max-w-full object-contain"
                />
              ) : (
                <span className="text-[10px] text-slate-500">
                  Signature / Left Hand Thumb Impression
                </span>
              )}
            </div>
          </div>

          <label className="flex items-start gap-2 text-xs text-slate-800 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={form.declarationAccepted}
              onChange={(e) => setForm({ ...form, declarationAccepted: e.target.checked })}
              className="mt-0.5 accent-blue-900"
            />
            <span>
              I confirm the requested PAN CR-01 corrections and authorize Priyanshu Enterprises to
              submit this correction request.
            </span>
          </label>
          {errors.declarationAccepted && (
            <p data-form-error="true" className="text-xs text-red-700">
              {errors.declarationAccepted}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2 no-print">
          <p className="text-xs text-slate-500">
            * Existing PAN, Aadhaar, and at least 1 ticked correction row required
          </p>
          <button
            type="submit"
            className="px-6 py-3 rounded-lg bg-blue-900 hover:bg-blue-800 text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            Submit PAN Correction (CR-01)
          </button>
        </div>
      </div>
    </form>
  );
}
