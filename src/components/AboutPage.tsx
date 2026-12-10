import { ArrowRight, Award, Clock, MapPin, ShieldCheck } from 'lucide-react';
import { CAFE_CONTACT } from '../data/servicesData';
import { PageRoute } from '../types/portal';

interface AboutPageProps {
  onNavigate: (page: PageRoute) => void;
}

export function AboutPage({ onNavigate }: AboutPageProps) {
  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-14">
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="lg:col-span-6 p-6 sm:p-10 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <p className="text-xs font-semibold text-blue-900">About Priyanshu Enterprises</p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">
              Trusted Citizen Digital Services &amp; Courier Solutions
            </h1>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Priyanshu Enterprises serves individuals, students, professionals, and local
              businesses as a unified Cyber Cafe, Government Form Facilitation Desk, and Courier
              Dispatch Center. From official PAN Card applications (Form No. 93 &amp; CR-01) and
              Income Tax Returns to DTDC Courier parcels, we handle every submission with
              verified checklists and transparent pricing.
            </p>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              onClick={() => onNavigate('services')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-900 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer"
            >
              <span>Explore Online Services</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('contact')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-sm font-semibold cursor-pointer"
            >
              <span>Visit or Contact Us</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-6 relative min-h-[300px] bg-slate-100">
          <img
            src="/src/assets/images/hero_priyanshu_center_1796887057847.jpg"
            alt="Priyanshu Enterprises service center interior"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover lg:absolute lg:inset-0"
          />
        </div>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <ShieldCheck className="w-6 h-6 text-blue-900" />
          <h2 className="font-display text-lg font-bold text-slate-900">
            Zero-Error Document Verification
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Every PAN Form 93, CR-01 correction, and GST filing is pre-verified against UIDAI
            Aadhaar details and official documentary proof lists before portal upload.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <Award className="w-6 h-6 text-red-700" />
          <h2 className="font-display text-lg font-bold text-slate-900">
            Multi-Carrier Courier Flexibility
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Choose DTDC Courier for pan-India rural &amp; urban reach, DTDC Economy Parcel
            for budget shipping, or Priority Air Couriers for urgent metro deliveries.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <Clock className="w-6 h-6 text-emerald-700" />
          <h2 className="font-display text-lg font-bold text-slate-900">
            WhatsApp Status &amp; Receipt Desk
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Receive acknowledgement numbers, e-PAN downloads, and courier tracking links directly
            on WhatsApp without repeated counter visits.
          </p>
        </div>
      </section>

      <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="space-y-1.5">
          <h2 className="font-display text-xl font-bold text-slate-900 flex items-center gap-2">
            <MapPin className="w-5 h-5 text-blue-900" />
            Center Location &amp; Operating Hours
          </h2>
          <p className="text-sm text-slate-700">{CAFE_CONTACT.address}</p>
          <p className="text-xs text-slate-500">{CAFE_CONTACT.hours}</p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('courier')}
          className="px-5 py-2.5 rounded-lg bg-slate-900 hover:bg-blue-900 text-white text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer"
        >
          Track a Parcel
        </button>
      </section>
    </main>
  );
}
