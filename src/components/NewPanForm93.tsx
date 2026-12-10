import { FileText, Printer } from 'lucide-react';
import React, { useState } from 'react';
import {
  PROOF_OPTIONS_DOB,
  PROOF_OPTIONS_POA,
  PROOF_OPTIONS_POI,
} from '../data/servicesData';
import { NewPanFormData, UploadedDocument } from '../types/portal';
import { emptyAddress, validateNewPanForm } from '../utils/formValidation';

interface NewPanForm93Props {
  uploadedDocs: Record<string, UploadedDocument>;
  onSubmitSuccess: (data: NewPanFormData) => void;
}

const INCOME_OPTIONS = [
  'Salary',
  'Income from Business/Profession',
  'Income from House Property',
  'Capital Gains',
  'Income from Other Sources',
  'No Income',
];

export function NewPanForm93({ uploadedDocs, onSubmitSuccess }: NewPanForm93Props) {
  const [form, setForm] = useState<NewPanFormData>({
    firstName: '',
    middleName: '',
    lastName: '',
    nameAsPerAadhaar: '',
    gender: '',
    dobDay: '',
    dobMonth: '',
    dobYear: '',
    aadhaarNumber: '',
    residenceAddress: emptyAddress(),
    hasOfficeAddress: false,
    officeAddress: emptyAddress(),
    residentialStatus: 'Resident',
    passportNumber: '',
    tinNumber: '',
    countryCode: '+91',
    mobileNumber: '',
    emailId: '',
    stdCode: '',
    landlineNumber: '',
    sourcesOfIncome: ['No Income'],
    isSingleParent: 'No',
    fatherFirstName: '',
    fatherMiddleName: '',
    fatherLastName: '',
    motherFirstName: '',
    motherMiddleName: '',
    motherLastName: '',
    parentToPrint: 'Father',
    aoAreaCode: '',
    aoType: '',
    aoRangeCode: '',
    aoNumber: '',
    hasRepresentativeAssessee: false,
    raFirstName: '',
    raMiddleName: '',
    raLastName: '',
    raPan: '',
    raAadhaar: '',
    raAddress: emptyAddress(),
    raMobile: '',
    raEmail: '',
    communicationAddress: 'Residence Address',
    proofOfIdentityType: PROOF_OPTIONS_POI[0],
    proofOfAddressType: PROOF_OPTIONS_POA[0],
    proofOfDobType: PROOF_OPTIONS_DOB[2],
    verifierName: '',
    verifierCapacity: 'Self',
    declarationPlace: 'Prayagraj',
    declarationDate: new Date().toISOString().slice(0, 10),
    designation: 'Applicant',
    declarationAccepted: false,
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  const toggleIncome = (opt: string) => {
    setForm((prev) => {
      if (opt === 'No Income') {
        return { ...prev, sourcesOfIncome: ['No Income'] };
      }
      const withoutNoIncome = prev.sourcesOfIncome.filter((i) => i !== 'No Income');
      const exists = withoutNoIncome.includes(opt);
      const next = exists ? withoutNoIncome.filter((i) => i !== opt) : [...withoutNoIncome, opt];
      return { ...prev, sourcesOfIncome: next };
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validateNewPanForm(form);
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
      {/* Official Form Header matching PAN_CARD_FORM_5bc51e28.pdf */}
      <div className="p-5 sm:p-7 border-b-2 border-slate-800 bg-slate-50/70">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5 pb-3 border-b border-slate-200 no-print">
          <a
            href="/assets/aistudio/PAN_CARD_FORM_5bc51e28.pdf"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-900 hover:underline"
          >
            <FileText className="w-4 h-4" />
            <span>Open Official Form No. 93 Blank PDF</span>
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

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
          {/* Left Photo Box (4.5 cm x 3.5 cm) */}
          <div className="md:col-span-3 flex justify-center">
            <div className="w-32 h-36 border border-slate-700 bg-white flex flex-col items-center justify-center p-2 text-center overflow-hidden relative">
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

          {/* Center Form Title */}
          <div className="md:col-span-6 text-center space-y-1">
            <p className="font-display text-lg font-bold text-slate-950 tracking-tight">
              FORM NO. 93
            </p>
            <p className="text-xs font-semibold text-slate-800">[See rule 158]</p>
            <p className="text-sm font-bold text-slate-900">
              Application for Allotment of Permanent Account Number
            </p>
            <p className="text-xs font-semibold text-slate-700">
              [For an Individual being a Citizen of India]
            </p>
          </div>

          {/* Right Photo Box (4.5 cm x 3.5 cm) */}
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

      {/* PART A - Personal Information */}
      <div className="bg-slate-100 border-b border-slate-400 px-5 py-2.5 flex items-center justify-between">
        <h3 className="font-display text-xs sm:text-sm font-bold text-slate-900 uppercase tracking-wide">
          PART A — Personal Information
        </h3>
        <span className="text-[11px] font-mono text-slate-600">Items 1 to 10</span>
      </div>

      <div className="p-5 sm:p-6 space-y-6 text-sm">
        {/* 1. Name & Name as per Aadhaar */}
        <div className="space-y-3 pb-5 border-b border-slate-200">
          <p className="font-semibold text-slate-900">1. A. Full Name of Applicant</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="pan93-first" className="block text-xs font-medium text-slate-600 mb-1">
                First Name *
              </label>
              <input
                id="pan93-first"
                type="text"
                value={form.firstName}
                onChange={(e) => setForm({ ...form, firstName: e.target.value.toUpperCase() })}
                placeholder="FIRST NAME"
                className="w-full px-3 py-2 text-sm font-mono uppercase border border-slate-300 rounded focus:outline-none focus:border-blue-900"
              />
              {errors.firstName && (
                <p data-form-error="true" className="text-xs text-red-700 mt-1">
                  {errors.firstName}
                </p>
              )}
            </div>
            <div>
              <label htmlFor="pan93-middle" className="block text-xs font-medium text-slate-600 mb-1">
                Middle Name
              </label>
              <input
                id="pan93-middle"
                type="text"
                value={form.middleName}
                onChange={(e) => setForm({ ...form, middleName: e.target.value.toUpperCase() })}
                placeholder="MIDDLE NAME"
                className="w-full px-3 py-2 text-sm font-mono uppercase border border-slate-300 rounded focus:outline-none focus:border-blue-900"
              />
            </div>
            <div>
              <label htmlFor="pan93-last" className="block text-xs font-medium text-slate-600 mb-1">
                Last Name / Surname
              </label>
              <input
                id="pan93-last"
                type="text"
                value={form.lastName}
                onChange={(e) => setForm({ ...form, lastName: e.target.value.toUpperCase() })}
                placeholder="LAST NAME"
                className="w-full px-3 py-2 text-sm font-mono uppercase border border-slate-300 rounded focus:outline-none focus:border-blue-900"
              />
            </div>
          </div>

          <div>
            <label htmlFor="pan93-aadhaar-name" className="block text-xs font-semibold text-slate-800 mb-1">
              1. B. Name (as per Aadhaar) *
            </label>
            <input
              id="pan93-aadhaar-name"
              type="text"
              value={form.nameAsPerAadhaar}
              onChange={(e) => setForm({ ...form, nameAsPerAadhaar: e.target.value.toUpperCase() })}
              placeholder="EXACT NAME PRINTED ON AADHAAR CARD"
              className="w-full px-3 py-2 text-sm font-mono uppercase border border-slate-300 rounded focus:outline-none focus:border-blue-900"
            />
            {errors.nameAsPerAadhaar && (
              <p data-form-error="true" className="text-xs text-red-700 mt-1">
                {errors.nameAsPerAadhaar}
              </p>
            )}
          </div>
        </div>

        {/* 2. Gender, 3. DOB, 4. Aadhaar */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pb-5 border-b border-slate-200">
          <div>
            <span className="block text-xs font-semibold text-slate-800 mb-2">
              2. Gender (select one) *
            </span>
            <div className="flex flex-wrap gap-3">
              {(['Male', 'Female', 'Transgender'] as const).map((g) => (
                <label key={g} className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-800 cursor-pointer">
                  <input
                    type="radio"
                    name="pan93-gender"
                    checked={form.gender === g}
                    onChange={() => setForm({ ...form, gender: g })}
                    className="accent-blue-900"
                  />
                  <span>{g}</span>
                </label>
              ))}
            </div>
            {errors.gender && (
              <p data-form-error="true" className="text-xs text-red-700 mt-1">
                {errors.gender}
              </p>
            )}
          </div>

          <div>
            <span className="block text-xs font-semibold text-slate-800 mb-1.5">
              3. Date of Birth (DD / MM / YYYY) *
            </span>
            <div className="grid grid-cols-3 gap-2">
              <input
                type="text"
                maxLength={2}
                aria-label="Date of Birth Day"
                placeholder="DD"
                value={form.dobDay}
                onChange={(e) => setForm({ ...form, dobDay: e.target.value })}
                className="px-2.5 py-2 text-sm font-mono text-center border border-slate-300 rounded focus:outline-none focus:border-blue-900"
              />
              <input
                type="text"
                maxLength={2}
                aria-label="Date of Birth Month"
                placeholder="MM"
                value={form.dobMonth}
                onChange={(e) => setForm({ ...form, dobMonth: e.target.value })}
                className="px-2.5 py-2 text-sm font-mono text-center border border-slate-300 rounded focus:outline-none focus:border-blue-900"
              />
              <input
                type="text"
                maxLength={4}
                aria-label="Date of Birth Year"
                placeholder="YYYY"
                value={form.dobYear}
                onChange={(e) => setForm({ ...form, dobYear: e.target.value })}
                className="px-2.5 py-2 text-sm font-mono text-center border border-slate-300 rounded focus:outline-none focus:border-blue-900"
              />
            </div>
            {errors.dob && (
              <p data-form-error="true" className="text-xs text-red-700 mt-1">
                {errors.dob}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="pan93-aadhaar" className="block text-xs font-semibold text-slate-800 mb-1.5">
              4. Aadhaar Number (12 digits) *
            </label>
            <input
              id="pan93-aadhaar"
              type="text"
              maxLength={12}
              value={form.aadhaarNumber}
              onChange={(e) => setForm({ ...form, aadhaarNumber: e.target.value.replace(/\D/g, '') })}
              placeholder="123456789012"
              className="w-full px-3 py-2 text-sm font-mono tracking-wider border border-slate-300 rounded focus:outline-none focus:border-blue-900"
            />
            {errors.aadhaarNumber && (
              <p data-form-error="true" className="text-xs text-red-700 mt-1">
                {errors.aadhaarNumber}
              </p>
            )}
          </div>
        </div>

        {/* 5. Residence Address */}
        <div className="space-y-3 pb-5 border-b border-slate-200">
          <p className="font-semibold text-slate-900">5. Residence Address</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <input
              type="text"
              aria-label="Flat/Door/Building"
              placeholder="Flat / Door / Building"
              value={form.residenceAddress.flatDoorBuilding}
              onChange={(e) =>
                setForm({
                  ...form,
                  residenceAddress: { ...form.residenceAddress, flatDoorBuilding: e.target.value },
                })
              }
              className="px-3 py-2 text-xs border border-slate-300 rounded focus:outline-none focus:border-blue-900"
            />
            <input
              type="text"
              aria-label="Road/Street/Block/Sector"
              placeholder="Road / Street / Block / Sector"
              value={form.residenceAddress.roadStreetSector}
              onChange={(e) =>
                setForm({
                  ...form,
                  residenceAddress: { ...form.residenceAddress, roadStreetSector: e.target.value },
                })
              }
              className="px-3 py-2 text-xs border border-slate-300 rounded focus:outline-none focus:border-blue-900"
            />
            <input
              type="text"
              aria-label="Post Office"
              placeholder="Post Office"
              value={form.residenceAddress.postOffice}
              onChange={(e) =>
                setForm({
                  ...form,
                  residenceAddress: { ...form.residenceAddress, postOffice: e.target.value },
                })
              }
              className="px-3 py-2 text-xs border border-slate-300 rounded focus:outline-none focus:border-blue-900"
            />
            <div>
              <input
                type="text"
                aria-label="Area/Locality/Town/City"
                placeholder="Area / Locality / Town / City *"
                value={form.residenceAddress.areaLocalityCity}
                onChange={(e) =>
                  setForm({
                    ...form,
                    residenceAddress: { ...form.residenceAddress, areaLocalityCity: e.target.value },
                  })
                }
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded focus:outline-none focus:border-blue-900"
              />
              {errors.residenceCity && (
                <p data-form-error="true" className="text-xs text-red-700 mt-1">
                  {errors.residenceCity}
                </p>
              )}
            </div>
            <div>
              <input
                type="text"
                aria-label="District"
                placeholder="District *"
                value={form.residenceAddress.district}
                onChange={(e) =>
                  setForm({
                    ...form,
                    residenceAddress: { ...form.residenceAddress, district: e.target.value },
                  })
                }
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded focus:outline-none focus:border-blue-900"
              />
              {errors.residenceDistrict && (
                <p data-form-error="true" className="text-xs text-red-700 mt-1">
                  {errors.residenceDistrict}
                </p>
              )}
            </div>
            <div>
              <input
                type="text"
                aria-label="State/Union Territory"
                placeholder="State / Union Territory *"
                value={form.residenceAddress.stateUT}
                onChange={(e) =>
                  setForm({
                    ...form,
                    residenceAddress: { ...form.residenceAddress, stateUT: e.target.value },
                  })
                }
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded focus:outline-none focus:border-blue-900"
              />
              {errors.residenceState && (
                <p data-form-error="true" className="text-xs text-red-700 mt-1">
                  {errors.residenceState}
                </p>
              )}
            </div>
            <input
              type="text"
              aria-label="Country/Region"
              placeholder="Country / Region"
              value={form.residenceAddress.country}
              onChange={(e) =>
                setForm({
                  ...form,
                  residenceAddress: { ...form.residenceAddress, country: e.target.value },
                })
              }
              className="px-3 py-2 text-xs border border-slate-300 rounded focus:outline-none focus:border-blue-900"
            />
            <div>
              <input
                type="text"
                maxLength={6}
                aria-label="PIN / ZIP CODE"
                placeholder="PIN / ZIP CODE *"
                value={form.residenceAddress.pinCode}
                onChange={(e) =>
                  setForm({
                    ...form,
                    residenceAddress: {
                      ...form.residenceAddress,
                      pinCode: e.target.value.replace(/\D/g, ''),
                    },
                  })
                }
                className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded focus:outline-none focus:border-blue-900"
              />
              {errors.residencePin && (
                <p data-form-error="true" className="text-xs text-red-700 mt-1">
                  {errors.residencePin}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* 6. Office Address (Optional) */}
        <div className="pb-5 border-b border-slate-200 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <p className="font-semibold text-slate-900">6. Office Address (if applicable)</p>
            <label className="inline-flex items-center gap-2 text-xs font-medium text-blue-900 cursor-pointer">
              <input
                type="checkbox"
                checked={form.hasOfficeAddress}
                onChange={(e) => setForm({ ...form, hasOfficeAddress: e.target.checked })}
                className="accent-blue-900"
              />
              <span>Include Office Address</span>
            </label>
          </div>
          {form.hasOfficeAddress && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
              <input
                type="text"
                placeholder="Office / Building"
                value={form.officeAddress.flatDoorBuilding}
                onChange={(e) =>
                  setForm({
                    ...form,
                    officeAddress: { ...form.officeAddress, flatDoorBuilding: e.target.value },
                  })
                }
                className="px-3 py-2 text-xs border border-slate-300 rounded"
              />
              <input
                type="text"
                placeholder="Road / Street / Sector"
                value={form.officeAddress.roadStreetSector}
                onChange={(e) =>
                  setForm({
                    ...form,
                    officeAddress: { ...form.officeAddress, roadStreetSector: e.target.value },
                  })
                }
                className="px-3 py-2 text-xs border border-slate-300 rounded"
              />
              <input
                type="text"
                placeholder="City / Town"
                value={form.officeAddress.areaLocalityCity}
                onChange={(e) =>
                  setForm({
                    ...form,
                    officeAddress: { ...form.officeAddress, areaLocalityCity: e.target.value },
                  })
                }
                className="px-3 py-2 text-xs border border-slate-300 rounded"
              />
              <input
                type="text"
                maxLength={6}
                placeholder="Office PIN Code"
                value={form.officeAddress.pinCode}
                onChange={(e) =>
                  setForm({
                    ...form,
                    officeAddress: { ...form.officeAddress, pinCode: e.target.value },
                  })
                }
                className="px-3 py-2 text-xs font-mono border border-slate-300 rounded"
              />
            </div>
          )}
        </div>

        {/* 7-9 Residential Status, Passport, TIN */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pb-5 border-b border-slate-200">
          <div>
            <span className="block text-xs font-semibold text-slate-800 mb-2">
              7. Residential Status *
            </span>
            <div className="space-y-1.5">
              {(
                ['Resident', 'Non Resident', 'Resident but Not Ordinarily Resident'] as const
              ).map((st) => (
                <label key={st} className="flex items-center gap-2 text-xs text-slate-800 cursor-pointer">
                  <input
                    type="radio"
                    name="pan93-res-status"
                    checked={form.residentialStatus === st}
                    onChange={() => setForm({ ...form, residentialStatus: st })}
                    className="accent-blue-900"
                  />
                  <span>{st}</span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="pan93-passport" className="block text-xs font-semibold text-slate-800 mb-1.5">
              8. Passport Number (Mandatory for NRI / RNOR)
            </label>
            <input
              id="pan93-passport"
              type="text"
              value={form.passportNumber}
              onChange={(e) => setForm({ ...form, passportNumber: e.target.value.toUpperCase() })}
              placeholder="Optional for Resident Indian"
              className="w-full px-3 py-2 text-xs font-mono uppercase border border-slate-300 rounded"
            />
            {errors.passportNumber && (
              <p data-form-error="true" className="text-xs text-red-700 mt-1">
                {errors.passportNumber}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="pan93-tin" className="block text-xs font-semibold text-slate-800 mb-1.5">
              9. Taxpayer Identification Number (TIN) in Country of Residence
            </label>
            <input
              id="pan93-tin"
              type="text"
              value={form.tinNumber}
              onChange={(e) => setForm({ ...form, tinNumber: e.target.value })}
              placeholder="If applicable"
              className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded"
            />
          </div>
        </div>

        {/* 10. Contact Details */}
        <div className="space-y-3">
          <p className="font-semibold text-slate-900">10. Contact Details</p>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <label htmlFor="pan93-cc" className="block text-xs text-slate-600 mb-1">
                Country Code
              </label>
              <input
                id="pan93-cc"
                type="text"
                value={form.countryCode}
                onChange={(e) => setForm({ ...form, countryCode: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded"
              />
            </div>
            <div>
              <label htmlFor="pan93-mobile" className="block text-xs text-slate-600 mb-1">
                (i) Mobile Number *
              </label>
              <input
                id="pan93-mobile"
                type="tel"
                maxLength={10}
                value={form.mobileNumber}
                onChange={(e) => setForm({ ...form, mobileNumber: e.target.value.replace(/\D/g, '') })}
                placeholder="8528458256"
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded"
              />
              {errors.mobileNumber && (
                <p data-form-error="true" className="text-xs text-red-700 mt-1">
                  {errors.mobileNumber}
                </p>
              )}
            </div>
            <div>
              <label htmlFor="pan93-email" className="block text-xs text-slate-600 mb-1">
                (ii) Email ID *
              </label>
              <input
                id="pan93-email"
                type="email"
                value={form.emailId}
                onChange={(e) => setForm({ ...form, emailId: e.target.value })}
                placeholder="applicant@email.com"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded"
              />
              {errors.emailId && (
                <p data-form-error="true" className="text-xs text-red-700 mt-1">
                  {errors.emailId}
                </p>
              )}
            </div>
            <div>
              <label htmlFor="pan93-landline" className="block text-xs text-slate-600 mb-1">
                (iii) STD &amp; Landline (if any)
              </label>
              <input
                id="pan93-landline"
                type="text"
                value={form.landlineNumber}
                onChange={(e) => setForm({ ...form, landlineNumber: e.target.value })}
                placeholder="0532-2400000"
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded"
              />
            </div>
          </div>
        </div>
      </div>

      {/* PART B - Source of Income */}
      <div className="bg-slate-100 border-y border-slate-400 px-5 py-2.5">
        <h3 className="font-display text-xs sm:text-sm font-bold text-slate-900 uppercase tracking-wide">
          PART B — Source of Income (Item 11 · Select one or more)
        </h3>
      </div>
      <div className="p-5 sm:p-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {INCOME_OPTIONS.map((opt) => (
            <label
              key={opt}
              className="flex items-center gap-2 text-xs font-medium text-slate-800 border border-slate-200 rounded-lg px-3 py-2.5 cursor-pointer hover:bg-slate-50"
            >
              <input
                type="checkbox"
                checked={form.sourcesOfIncome.includes(opt)}
                onChange={() => toggleIncome(opt)}
                className="accent-blue-900"
              />
              <span>{opt}</span>
            </label>
          ))}
        </div>
        {errors.sourcesOfIncome && (
          <p data-form-error="true" className="text-xs text-red-700 mt-2">
            {errors.sourcesOfIncome}
          </p>
        )}
      </div>

      {/* PART C - Details of Parents */}
      <div className="bg-slate-100 border-y border-slate-400 px-5 py-2.5">
        <h3 className="font-display text-xs sm:text-sm font-bold text-slate-900 uppercase tracking-wide">
          PART C — Details of Parents (Items 12 to 15)
        </h3>
      </div>
      <div className="p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center gap-6 text-xs">
          <span className="font-semibold text-slate-800">
            12. Whether mother/father is a single parent?
          </span>
          {(['Yes', 'No'] as const).map((ans) => (
            <label key={ans} className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="radio"
                name="pan93-single-parent"
                checked={form.isSingleParent === ans}
                onChange={() => setForm({ ...form, isSingleParent: ans })}
                className="accent-blue-900"
              />
              <span>{ans}</span>
            </label>
          ))}
        </div>

        <div className="space-y-2">
          <p className="text-xs font-semibold text-slate-800">13. Father&apos;s Name</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              placeholder="Father's First Name *"
              value={form.fatherFirstName}
              onChange={(e) => setForm({ ...form, fatherFirstName: e.target.value.toUpperCase() })}
              className="px-3 py-2 text-xs font-mono uppercase border border-slate-300 rounded"
            />
            <input
              type="text"
              placeholder="Father's Middle Name"
              value={form.fatherMiddleName}
              onChange={(e) => setForm({ ...form, fatherMiddleName: e.target.value.toUpperCase() })}
              className="px-3 py-2 text-xs font-mono uppercase border border-slate-300 rounded"
            />
            <input
              type="text"
              placeholder="Father's Last Name"
              value={form.fatherLastName}
              onChange={(e) => setForm({ ...form, fatherLastName: e.target.value.toUpperCase() })}
              className="px-3 py-2 text-xs font-mono uppercase border border-slate-300 rounded"
            />
          </div>
          {errors.fatherName && (
            <p data-form-error="true" className="text-xs text-red-700">
              {errors.fatherName}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <p className="text-xs font-semibold text-slate-800">14. Mother&apos;s Name (Optional unless single parent)</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              placeholder="Mother's First Name"
              value={form.motherFirstName}
              onChange={(e) => setForm({ ...form, motherFirstName: e.target.value.toUpperCase() })}
              className="px-3 py-2 text-xs font-mono uppercase border border-slate-300 rounded"
            />
            <input
              type="text"
              placeholder="Mother's Middle Name"
              value={form.motherMiddleName}
              onChange={(e) => setForm({ ...form, motherMiddleName: e.target.value.toUpperCase() })}
              className="px-3 py-2 text-xs font-mono uppercase border border-slate-300 rounded"
            />
            <input
              type="text"
              placeholder="Mother's Last Name"
              value={form.motherLastName}
              onChange={(e) => setForm({ ...form, motherLastName: e.target.value.toUpperCase() })}
              className="px-3 py-2 text-xs font-mono uppercase border border-slate-300 rounded"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-xs pt-1">
          <span className="font-semibold text-slate-800">
            15. Name of parent to be printed on Permanent Account Number card *
          </span>
          {(['Father', 'Mother'] as const).map((p) => (
            <label key={p} className="inline-flex items-center gap-1.5 cursor-pointer font-medium">
              <input
                type="radio"
                name="pan93-parent-print"
                checked={form.parentToPrint === p}
                onChange={() => setForm({ ...form, parentToPrint: p })}
                className="accent-blue-900"
              />
              <span>{p}</span>
            </label>
          ))}
        </div>
      </div>

      {/* PART D - Assessing Officer (AO Code) */}
      <div className="bg-slate-100 border-y border-slate-400 px-5 py-2.5">
        <h3 className="font-display text-xs sm:text-sm font-bold text-slate-900 uppercase tracking-wide">
          PART D — Assessing Officer (AO Code · Item 16)
        </h3>
      </div>
      <div className="p-5 sm:p-6 grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div>
          <label htmlFor="ao-area" className="block text-xs text-slate-600 mb-1">
            (i) Area Code
          </label>
          <input
            id="ao-area"
            type="text"
            maxLength={3}
            placeholder="e.g. LKO"
            value={form.aoAreaCode}
            onChange={(e) => setForm({ ...form, aoAreaCode: e.target.value.toUpperCase() })}
            className="w-full px-3 py-2 text-xs font-mono uppercase border border-slate-300 rounded"
          />
        </div>
        <div>
          <label htmlFor="ao-type" className="block text-xs text-slate-600 mb-1">
            (ii) AO Type
          </label>
          <input
            id="ao-type"
            type="text"
            maxLength={2}
            placeholder="W / C"
            value={form.aoType}
            onChange={(e) => setForm({ ...form, aoType: e.target.value.toUpperCase() })}
            className="w-full px-3 py-2 text-xs font-mono uppercase border border-slate-300 rounded"
          />
        </div>
        <div>
          <label htmlFor="ao-range" className="block text-xs text-slate-600 mb-1">
            (iii) Range Code
          </label>
          <input
            id="ao-range"
            type="text"
            maxLength={3}
            placeholder="e.g. 12"
            value={form.aoRangeCode}
            onChange={(e) => setForm({ ...form, aoRangeCode: e.target.value })}
            className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded"
          />
        </div>
        <div>
          <label htmlFor="ao-no" className="block text-xs text-slate-600 mb-1">
            (iv) AO No.
          </label>
          <input
            id="ao-no"
            type="text"
            maxLength={2}
            placeholder="e.g. 3"
            value={form.aoNumber}
            onChange={(e) => setForm({ ...form, aoNumber: e.target.value })}
            className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded"
          />
        </div>
      </div>

      {/* PART E & F - Representative Assessee + Communication Address */}
      <div className="bg-slate-100 border-y border-slate-400 px-5 py-2.5 flex items-center justify-between">
        <h3 className="font-display text-xs sm:text-sm font-bold text-slate-900 uppercase tracking-wide">
          PART E &amp; F — Representative Assessee (17–21) &amp; Communication Address (22)
        </h3>
      </div>
      <div className="p-5 sm:p-6 space-y-4">
        <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-800 cursor-pointer">
          <input
            type="checkbox"
            checked={form.hasRepresentativeAssessee}
            onChange={(e) => setForm({ ...form, hasRepresentativeAssessee: e.target.checked })}
            className="accent-blue-900"
          />
          <span>Apply through Representative Assessee (for Minor / Deceased / Special cases)</span>
        </label>

        {form.hasRepresentativeAssessee && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 rounded-lg bg-slate-50 border border-slate-200">
            <input
              type="text"
              placeholder="RA First Name"
              value={form.raFirstName}
              onChange={(e) => setForm({ ...form, raFirstName: e.target.value.toUpperCase() })}
              className="px-3 py-2 text-xs border border-slate-300 rounded bg-white"
            />
            <input
              type="text"
              placeholder="RA Last Name"
              value={form.raLastName}
              onChange={(e) => setForm({ ...form, raLastName: e.target.value.toUpperCase() })}
              className="px-3 py-2 text-xs border border-slate-300 rounded bg-white"
            />
            <input
              type="text"
              maxLength={10}
              placeholder="RA PAN (if any)"
              value={form.raPan}
              onChange={(e) => setForm({ ...form, raPan: e.target.value.toUpperCase() })}
              className="px-3 py-2 text-xs font-mono border border-slate-300 rounded bg-white"
            />
          </div>
        )}

        <div className="flex flex-wrap items-center gap-5 text-xs pt-1">
          <span className="font-semibold text-slate-800">22. Address for Communication:</span>
          {(
            ['Residence Address', 'Representative Assessee Address', 'Office Address'] as const
          ).map((comm) => (
            <label key={comm} className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="radio"
                name="pan93-comm"
                checked={form.communicationAddress === comm}
                onChange={() => setForm({ ...form, communicationAddress: comm })}
                className="accent-blue-900"
              />
              <span>{comm}</span>
            </label>
          ))}
        </div>
      </div>

      {/* PART G - Declaration & Verification */}
      <div className="bg-slate-100 border-y border-slate-400 px-5 py-2.5">
        <h3 className="font-display text-xs sm:text-sm font-bold text-slate-900 uppercase tracking-wide">
          PART G — Documents Submitted (23) &amp; Verification / Declaration
        </h3>
      </div>
      <div className="p-5 sm:p-6 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label htmlFor="pan93-poi" className="block text-xs font-semibold text-slate-700 mb-1">
              (i) Proof of Identity
            </label>
            <select
              id="pan93-poi"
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
            <label htmlFor="pan93-poa" className="block text-xs font-semibold text-slate-700 mb-1">
              (ii) Proof of Address
            </label>
            <select
              id="pan93-poa"
              value={form.proofOfAddressType}
              onChange={(e) => setForm({ ...form, proofOfAddressType: e.target.value })}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded bg-white"
            >
              {PROOF_OPTIONS_POA.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="pan93-dob-proof" className="block text-xs font-semibold text-slate-700 mb-1">
              (iii) Proof of Date of Birth
            </label>
            <select
              id="pan93-dob-proof"
              value={form.proofOfDobType}
              onChange={(e) => setForm({ ...form, proofOfDobType: e.target.value })}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded bg-white"
            >
              {PROOF_OPTIONS_DOB.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Verification Declaration Box */}
        <div className="border border-slate-300 rounded-lg p-4 sm:p-5 bg-slate-50/70 space-y-4">
          <p className="text-xs font-bold text-center text-slate-900 uppercase">
            Verification &amp; Declaration
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label htmlFor="pan93-verifier" className="block font-semibold text-slate-700 mb-1">
                a. I (Applicant / Verifier Full Name) *
              </label>
              <input
                id="pan93-verifier"
                type="text"
                value={form.verifierName}
                onChange={(e) => setForm({ ...form, verifierName: e.target.value.toUpperCase() })}
                placeholder="APPLICANT FULL NAME"
                className="w-full px-3 py-2 font-mono uppercase border border-slate-300 rounded bg-white"
              />
              {errors.verifierName && (
                <p data-form-error="true" className="text-xs text-red-700 mt-1">
                  {errors.verifierName}
                </p>
              )}
            </div>
            <div>
              <label htmlFor="pan93-capacity" className="block font-semibold text-slate-700 mb-1">
                In the capacity of
              </label>
              <select
                id="pan93-capacity"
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
            belief. I declare that the applicant does not possess Permanent Account Number and
            shall be liable for legal consequences under Income-Tax Act, 2025 if this declaration is
            found to be incorrect.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
            <div>
              <label htmlFor="pan93-place" className="block text-xs font-semibold text-slate-700 mb-1">
                Place *
              </label>
              <input
                id="pan93-place"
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
              <label htmlFor="pan93-date" className="block text-xs font-semibold text-slate-700 mb-1">
                Date
              </label>
              <input
                id="pan93-date"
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
                  Signature / Left Thumb Impression (upload in Documents panel)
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
              I confirm that all Form No. 93 details match my uploaded documents and authorize
              Priyanshu Enterprises to process this New PAN Card application.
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
            * Required Form No. 93 fields · Supporting files attached from side panel
          </p>
          <button
            type="submit"
            className="px-6 py-3 rounded-lg bg-blue-900 hover:bg-blue-800 text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            Submit New PAN Card Form
          </button>
        </div>
      </div>
    </form>
  );
}
