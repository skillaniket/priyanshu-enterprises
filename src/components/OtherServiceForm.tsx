import { Printer } from 'lucide-react';
import React, { useState } from 'react';
import { OnlineServiceId, SimpleServiceFormData } from '../types/portal';
import { validateSimpleServiceForm } from '../utils/formValidation';

interface OtherServiceFormProps {
  serviceId: Exclude<OnlineServiceId, 'new-pan' | 'pan-correction'>;
  serviceTitle: string;
  onSubmitSuccess: (data: SimpleServiceFormData) => void;
}

export function OtherServiceForm({
  serviceId,
  serviceTitle,
  onSubmitSuccess,
}: OtherServiceFormProps) {
  const [form, setForm] = useState<SimpleServiceFormData>({
    fullName: '',
    mobileNumber: '',
    emailId: '',
    panNumber: '',
    aadhaarNumber: '',
    dob: '',
    assessmentYear: 'AY 2026-27',
    incomeCategory: 'Salaried (ITR-1)',
    gstServiceType: 'New GST Registration',
    udyamActivity: 'Services',
    fssaiCategory: 'Basic FSSAI Registration (Turnover up to Rs. 12 Lakh)',
    businessName: '',
    businessConstitution: 'Proprietorship',
    address: '',
    pinCode: '',
    notes: '',
    consentAccepted: false,
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validateSimpleServiceForm(serviceId, form);
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    onSubmitSuccess(form);
  };

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6"
    >
      <div className="border-b border-slate-100 pb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-display text-xl font-bold text-slate-900">
            {serviceTitle} — Application Form
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            Fill your details below and upload the required documents from the Documents Panel.
          </p>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer no-print"
        >
          <Printer className="w-3.5 h-3.5" />
          <span>Print Form</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="svc-fullname" className="block text-xs font-semibold text-slate-700 mb-1.5">
            Applicant Full Name (as per Aadhaar / PAN) *
          </label>
          <input
            id="svc-fullname"
            type="text"
            value={form.fullName}
            onChange={(e) => setForm({ ...form, fullName: e.target.value })}
            placeholder="Enter full name"
            className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-900"
          />
          {errors.fullName && <p className="text-xs text-red-700 mt-1">{errors.fullName}</p>}
        </div>

        <div>
          <label htmlFor="svc-mobile" className="block text-xs font-semibold text-slate-700 mb-1.5">
            WhatsApp / Aadhaar Linked Mobile Number *
          </label>
          <input
            id="svc-mobile"
            type="tel"
            maxLength={10}
            value={form.mobileNumber}
            onChange={(e) => setForm({ ...form, mobileNumber: e.target.value.replace(/\D/g, '') })}
            placeholder="10-digit mobile number"
            className="w-full px-3.5 py-2.5 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-blue-900"
          />
          {errors.mobileNumber && (
            <p className="text-xs text-red-700 mt-1">{errors.mobileNumber}</p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="svc-email" className="block text-xs font-semibold text-slate-700 mb-1.5">
            Email ID
          </label>
          <input
            id="svc-email"
            type="email"
            value={form.emailId}
            onChange={(e) => setForm({ ...form, emailId: e.target.value })}
            placeholder="applicant@email.com"
            className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-900"
          />
          {errors.emailId && <p className="text-xs text-red-700 mt-1">{errors.emailId}</p>}
        </div>

        {serviceId === 'instant-epan' ? (
          <div>
            <label htmlFor="svc-dob" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Date of Birth (as per Aadhaar) *
            </label>
            <input
              id="svc-dob"
              type="date"
              value={form.dob}
              onChange={(e) => setForm({ ...form, dob: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-blue-900"
            />
            {errors.dob && <p className="text-xs text-red-700 mt-1">{errors.dob}</p>}
          </div>
        ) : (
          <div>
            <label htmlFor="svc-pan" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Permanent Account Number (PAN) *
            </label>
            <input
              id="svc-pan"
              type="text"
              maxLength={10}
              value={form.panNumber}
              onChange={(e) => setForm({ ...form, panNumber: e.target.value.toUpperCase() })}
              placeholder="ABCDE1234F"
              className="w-full px-3.5 py-2.5 text-sm font-mono uppercase border border-slate-300 rounded-lg focus:outline-none focus:border-blue-900"
            />
            {errors.panNumber && <p className="text-xs text-red-700 mt-1">{errors.panNumber}</p>}
          </div>
        )}
      </div>

      {serviceId !== 'gst' && (
        <div>
          <label htmlFor="svc-aadhaar" className="block text-xs font-semibold text-slate-700 mb-1.5">
            Aadhaar Number (12 digits) *
          </label>
          <input
            id="svc-aadhaar"
            type="text"
            maxLength={12}
            value={form.aadhaarNumber}
            onChange={(e) =>
              setForm({ ...form, aadhaarNumber: e.target.value.replace(/\D/g, '') })
            }
            placeholder="123456789012"
            className="w-full px-3.5 py-2.5 text-sm font-mono tracking-wider border border-slate-300 rounded-lg focus:outline-none focus:border-blue-900"
          />
          {errors.aadhaarNumber && (
            <p className="text-xs text-red-700 mt-1">{errors.aadhaarNumber}</p>
          )}
        </div>
      )}

      {serviceId === 'itr' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="itr-ay" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Assessment Year
            </label>
            <select
              id="itr-ay"
              value={form.assessmentYear}
              onChange={(e) => setForm({ ...form, assessmentYear: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option>AY 2026-27</option>
              <option>AY 2025-26</option>
              <option>AY 2024-25 (Updated Return)</option>
            </select>
          </div>
          <div>
            <label htmlFor="itr-cat" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Primary Income Category *
            </label>
            <select
              id="itr-cat"
              value={form.incomeCategory}
              onChange={(e) => setForm({ ...form, incomeCategory: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option>Salaried (ITR-1)</option>
              <option>Business / Shop / Presumptive 44AD (ITR-4)</option>
              <option>Freelancer / Professional 44ADA (ITR-4)</option>
              <option>Capital Gains / Mutual Funds (ITR-2)</option>
              <option>Proprietorship / F&amp;O Trading (ITR-3)</option>
            </select>
            {errors.incomeCategory && (
              <p className="text-xs text-red-700 mt-1">{errors.incomeCategory}</p>
            )}
          </div>
        </div>
      )}

      {serviceId === 'gst' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="gst-type" className="block text-xs font-semibold text-slate-700 mb-1.5">
                GST Service Required
              </label>
              <select
                id="gst-type"
                value={form.gstServiceType}
                onChange={(e) => setForm({ ...form, gstServiceType: e.target.value })}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option>New GST Registration</option>
                <option>Monthly / Quarterly Return (GSTR-1 &amp; 3B)</option>
                <option>GST Core / Non-Core Amendment</option>
                <option>GST Cancellation / Revocation</option>
              </select>
            </div>
            <div>
              <label htmlFor="gst-const" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Constitution of Business
              </label>
              <select
                id="gst-const"
                value={form.businessConstitution}
                onChange={(e) => setForm({ ...form, businessConstitution: e.target.value })}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option>Proprietorship</option>
                <option>Partnership Firm</option>
                <option>Private Limited Company</option>
                <option>LLP</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="gst-biz" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Trade / Business Name *
              </label>
              <input
                id="gst-biz"
                type="text"
                value={form.businessName}
                onChange={(e) => setForm({ ...form, businessName: e.target.value })}
                placeholder="e.g. Verma Traders"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
              />
              {errors.businessName && (
                <p className="text-xs text-red-700 mt-1">{errors.businessName}</p>
              )}
            </div>
            <div>
              <label htmlFor="gst-pin" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Business PIN Code *
              </label>
              <input
                id="gst-pin"
                type="text"
                maxLength={6}
                value={form.pinCode}
                onChange={(e) => setForm({ ...form, pinCode: e.target.value.replace(/\D/g, '') })}
                placeholder="211001"
                className="w-full px-3.5 py-2.5 text-sm font-mono border border-slate-300 rounded-lg"
              />
              {errors.pinCode && <p className="text-xs text-red-700 mt-1">{errors.pinCode}</p>}
            </div>
          </div>
        </div>
      )}

      {serviceId === 'aadhaar-udyam' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="udyam-activity" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Major Enterprise Activity
              </label>
              <select
                id="udyam-activity"
                value={form.udyamActivity}
                onChange={(e) => setForm({ ...form, udyamActivity: e.target.value })}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option>Services</option>
                <option>Trading / Retail &amp; Wholesale Shop</option>
                <option>Manufacturing</option>
              </select>
            </div>
            <div>
              <label htmlFor="udyam-org" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Type of Organisation
              </label>
              <select
                id="udyam-org"
                value={form.businessConstitution}
                onChange={(e) => setForm({ ...form, businessConstitution: e.target.value })}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option>Proprietorship</option>
                <option>Hindu Undivided Family (HUF)</option>
                <option>Partnership Firm</option>
                <option>Private Limited Company</option>
                <option>Limited Liability Partnership (LLP)</option>
                <option>Self Help Group / Society</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="udyam-biz" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Enterprise / Shop Name *
              </label>
              <input
                id="udyam-biz"
                type="text"
                value={form.businessName}
                onChange={(e) => setForm({ ...form, businessName: e.target.value })}
                placeholder="e.g. Priyanshu Kirana & Digital Store"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
              />
              {errors.businessName && (
                <p className="text-xs text-red-700 mt-1">{errors.businessName}</p>
              )}
            </div>
            <div>
              <label htmlFor="udyam-pin" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Enterprise PIN Code *
              </label>
              <input
                id="udyam-pin"
                type="text"
                maxLength={6}
                value={form.pinCode}
                onChange={(e) => setForm({ ...form, pinCode: e.target.value.replace(/\D/g, '') })}
                placeholder="211002"
                className="w-full px-3.5 py-2.5 text-sm font-mono border border-slate-300 rounded-lg"
              />
              {errors.pinCode && <p className="text-xs text-red-700 mt-1">{errors.pinCode}</p>}
            </div>
          </div>
        </div>
      )}

      {serviceId === 'food-license' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="fssai-tier" className="block text-xs font-semibold text-slate-700 mb-1.5">
                FSSAI Licence Type
              </label>
              <select
                id="fssai-tier"
                value={form.fssaiCategory}
                onChange={(e) => setForm({ ...form, fssaiCategory: e.target.value })}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option>Basic FSSAI Registration (Turnover up to Rs. 12 Lakh)</option>
                <option>State FSSAI Licence (Turnover Rs. 12 Lakh – 20 Crore)</option>
                <option>FSSAI Renewal / Modification</option>
              </select>
            </div>
            <div>
              <label htmlFor="fssai-nature" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Kind of Food Business
              </label>
              <select
                id="fssai-nature"
                value={form.businessConstitution}
                onChange={(e) => setForm({ ...form, businessConstitution: e.target.value })}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option>Retail / Kirana / General Store</option>
                <option>Restaurant / Cafe / Dhaba / Cloud Kitchen</option>
                <option>Sweet Shop / Bakery / Snacks</option>
                <option>Dairy / Milk &amp; Ice Cream Vendor</option>
                <option>Food Manufacturer / Wholesaler</option>
                <option>Home Kitchen / Tiffin / Catering</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="fssai-biz" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Food Business / Shop Name *
              </label>
              <input
                id="fssai-biz"
                type="text"
                value={form.businessName}
                onChange={(e) => setForm({ ...form, businessName: e.target.value })}
                placeholder="e.g. Prayag Sweets & Restaurant"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
              />
              {errors.businessName && (
                <p className="text-xs text-red-700 mt-1">{errors.businessName}</p>
              )}
            </div>
            <div>
              <label htmlFor="fssai-pin" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Shop PIN Code *
              </label>
              <input
                id="fssai-pin"
                type="text"
                maxLength={6}
                value={form.pinCode}
                onChange={(e) => setForm({ ...form, pinCode: e.target.value.replace(/\D/g, '') })}
                placeholder="211002"
                className="w-full px-3.5 py-2.5 text-sm font-mono border border-slate-300 rounded-lg"
              />
              {errors.pinCode && <p className="text-xs text-red-700 mt-1">{errors.pinCode}</p>}
            </div>
          </div>
        </div>
      )}

      <div>
        <label htmlFor="svc-notes" className="block text-xs font-semibold text-slate-700 mb-1.5">
          Additional Remarks / Special Instructions (Optional)
        </label>
        <textarea
          id="svc-notes"
          rows={3}
          value={form.notes}
          onChange={(e) => setForm({ ...form, notes: e.target.value })}
          placeholder="Any notes for Priyanshu Enterprises operator..."
          className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
        />
      </div>

      <div>
        <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={form.consentAccepted}
            onChange={(e) => setForm({ ...form, consentAccepted: e.target.checked })}
            className="mt-0.5 accent-blue-900"
          />
          <span>
            I declare that the information above is accurate and authorize Priyanshu Enterprises to
            prepare and file this {serviceTitle} request.
          </span>
        </label>
        {errors.consentAccepted && (
          <p className="text-xs text-red-700 mt-1">{errors.consentAccepted}</p>
        )}
      </div>

      <button
        type="submit"
        className="px-6 py-3 rounded-lg bg-blue-900 hover:bg-blue-800 text-white text-sm font-semibold transition-colors cursor-pointer"
      >
        Submit {serviceTitle} Request
      </button>
    </form>
  );
}
