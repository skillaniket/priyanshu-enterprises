import { CheckCircle2, Clock, ExternalLink, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import React, { useState } from 'react';
import { CAFE_CONTACT } from '../data/servicesData';
import { User } from '../firebase';
import { buildWhatsAppUrl } from '../utils/courierLogic';
import { saveContactInquiryToCloud } from '../utils/firestoreService';
import { isValidMobile } from '../utils/formValidation';
import { ContactLocationMap } from './ContactLocationMap';

interface ContactPageProps {
  currentUser?: User | null;
}

export function ContactPage({ currentUser = null }: ContactPageProps) {
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [topic, setTopic] = useState('New PAN / PAN Correction');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submittedWaUrl, setSubmittedWaUrl] = useState<string | null>(null);
  const [cloudSynced, setCloudSynced] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!name.trim()) errs.name = 'Please enter your name';
    if (!isValidMobile(mobile)) errs.mobile = 'Enter a valid 10-digit mobile number';
    if (!message.trim()) errs.message = 'Please describe your query';
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    const waText = [
      `*PRIYANSHU ENTERPRISES — CONTACT INQUIRY*`,
      `Name: ${name.trim()}`,
      `Mobile: ${mobile.trim()}`,
      `Service Topic: ${topic}`,
      `Message: ${message.trim()}`,
    ].join('\n');

    setSubmittedWaUrl(buildWhatsAppUrl(CAFE_CONTACT.whatsappNumber, waText));
    setCloudSynced(false);

    if (currentUser?.emailVerified) {
      try {
        await saveContactInquiryToCloud(
          {
            id: `inq-${Date.now()}`,
            name: name.trim(),
            mobile: mobile.trim(),
            topic,
            message: message.trim(),
          },
          currentUser
        );
        setCloudSynced(true);
      } catch {
        // Keep WhatsApp inquiry seamless if cloud write is skipped/unavailable
      }
    }
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <div className="space-y-2 max-w-2xl">
        <p className="text-xs font-semibold text-blue-900">Contact Priyanshu Enterprises</p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">
          Visit Our Counter or Message Our WhatsApp Desk
        </h1>
        <p className="text-sm sm:text-base text-slate-600">
          Questions about PAN card documents, ITR/GST filing fees, or courier pickup? Reach our
          counter directly.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <MapPin className="w-5 h-5 text-blue-900 shrink-0 mt-0.5" />
              <div>
                <h2 className="text-sm font-bold text-slate-900">Office &amp; Cyber Cafe Address</h2>
                <p className="text-sm text-slate-600 mt-0.5 leading-relaxed">
                  {CAFE_CONTACT.address}
                </p>
                <a
                  href={CAFE_CONTACT.googleMapsShareUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-900 hover:text-blue-700 underline mt-1.5"
                >
                  <span>View Exact Location on Google Maps</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Phone className="w-5 h-5 text-blue-900 shrink-0 mt-0.5" />
              <div>
                <h2 className="text-sm font-bold text-slate-900">Mobile &amp; WhatsApp Number</h2>
                <a
                  href={`tel:${CAFE_CONTACT.phoneDisplay.replace(/\s+/g, '')}`}
                  className="inline-block font-mono text-sm font-semibold text-slate-800 hover:text-blue-900 mt-0.5"
                >
                  {CAFE_CONTACT.phoneDisplay}
                </a>
                <p className="text-xs text-slate-500 mt-0.5">
                  Call or WhatsApp directly at <span className="font-mono">8528458256</span>
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Mail className="w-5 h-5 text-blue-900 shrink-0 mt-0.5" />
              <div>
                <h2 className="text-sm font-bold text-slate-900">Email Support</h2>
                <p className="font-mono text-sm text-slate-700 mt-0.5">{CAFE_CONTACT.email}</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Clock className="w-5 h-5 text-blue-900 shrink-0 mt-0.5" />
              <div>
                <h2 className="text-sm font-bold text-slate-900">Counter Hours</h2>
                <p className="text-sm text-slate-600 mt-0.5">{CAFE_CONTACT.hours}</p>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 space-y-2.5">
            <a
              href={buildWhatsAppUrl(
                CAFE_CONTACT.whatsappNumber,
                'Hello Priyanshu Enterprises, I want to inquire about your online services / courier desk.'
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-sm font-semibold transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Chat on WhatsApp ({CAFE_CONTACT.phoneDisplay})</span>
            </a>

            <a
              href={`tel:${CAFE_CONTACT.phoneDisplay.replace(/\s+/g, '')}`}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-sm font-semibold transition-colors"
            >
              <Phone className="w-4 h-4 text-blue-900" />
              <span>Call {CAFE_CONTACT.phoneDisplay}</span>
            </a>
          </div>
        </div>

        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
          <h2 className="font-display text-xl font-bold text-slate-900">Send Inquiry Message</h2>

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="contact-name" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Full Name *
                </label>
                <input
                  id="contact-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your name"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-900"
                />
                {errors.name && <p className="text-xs text-red-700 mt-1">{errors.name}</p>}
              </div>

              <div>
                <label htmlFor="contact-mobile" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Mobile / WhatsApp Number *
                </label>
                <input
                  id="contact-mobile"
                  type="tel"
                  maxLength={10}
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  placeholder="10-digit mobile number"
                  className="w-full px-3.5 py-2.5 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-blue-900"
                />
                {errors.mobile && <p className="text-xs text-red-700 mt-1">{errors.mobile}</p>}
              </div>
            </div>

            <div>
              <label htmlFor="contact-topic" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Service Category
              </label>
              <select
                id="contact-topic"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-blue-900"
              >
                <option>New PAN / PAN Correction</option>
                <option>Instant e-PAN / PAN-Aadhaar Link</option>
                <option>Income Tax Return (ITR) / GST</option>
                <option>DTDC Courier / Parcel Dispatch</option>
                <option>General Cyber Cafe Query</option>
              </select>
            </div>

            <div>
              <label htmlFor="contact-message" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Your Message *
              </label>
              <textarea
                id="contact-message"
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Write your question or document query here..."
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-900"
              />
              {errors.message && <p className="text-xs text-red-700 mt-1">{errors.message}</p>}
            </div>

            <button
              type="submit"
              className="px-6 py-2.5 rounded-lg bg-blue-900 hover:bg-blue-800 text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              Submit Inquiry
            </button>
          </form>

          {submittedWaUrl && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {cloudSynced ? 'Inquiry Logged to Desk & Prepared' : 'Inquiry Prepared'}
                  </p>
                  <p className="text-xs text-slate-600">
                    Click below to forward your message directly to our WhatsApp desk (8528458256).
                  </p>
                </div>
              </div>
              <a
                href={submittedWaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold whitespace-nowrap shrink-0"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Send on WhatsApp</span>
              </a>
            </div>
          )}
        </div>
      </div>

      <ContactLocationMap />
    </main>
  );
}
