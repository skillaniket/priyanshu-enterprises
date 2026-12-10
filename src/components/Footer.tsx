import { CAFE_CONTACT } from '../data/servicesData';
import { OnlineServiceId, PageRoute } from '../types/portal';
import { buildWhatsAppUrl } from '../utils/courierLogic';

interface FooterProps {
  onNavigate: (page: PageRoute) => void;
  onSelectService: (serviceId: OnlineServiceId) => void;
}

export function Footer({ onNavigate, onSelectService }: FooterProps) {
  const quickWaUrl = buildWhatsAppUrl(
    CAFE_CONTACT.whatsappNumber,
    'Hello Priyanshu Enterprises, I would like assistance with an online service / courier booking.'
  );

  return (
    <footer className="bg-slate-950 text-slate-300 border-t border-slate-800 mt-20 no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
          <div className="md:col-span-5 space-y-3">
            <p className="font-display text-xl font-bold text-white tracking-tight">
              {CAFE_CONTACT.brandName}
            </p>
            <p className="text-sm text-slate-400 leading-relaxed max-w-md">
              {CAFE_CONTACT.tagline}. Authorized citizen facilitation for PAN Card, Aadhaar linking,
              Income Tax Return, GST compliance, DTDC Courier, and Express Domestic Dispatch.
            </p>
            <p className="text-xs text-slate-400 pt-1">{CAFE_CONTACT.address}</p>
            <p className="text-xs text-slate-400">{CAFE_CONTACT.hours}</p>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h3 className="text-sm font-semibold text-white">Online Services</h3>
            <ul className="space-y-2 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => onSelectService('new-pan')}
                  className="text-slate-400 hover:text-white transition-colors cursor-pointer text-left"
                >
                  New PAN Card (Form 93)
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onSelectService('pan-correction')}
                  className="text-slate-400 hover:text-white transition-colors cursor-pointer text-left"
                >
                  PAN Card Correction (CR-01)
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onSelectService('instant-epan')}
                  className="text-slate-400 hover:text-white transition-colors cursor-pointer text-left"
                >
                  Instant e-PAN
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onSelectService('pan-aadhaar-link')}
                  className="text-slate-400 hover:text-white transition-colors cursor-pointer text-left"
                >
                  PAN – Aadhaar Link
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onSelectService('itr')}
                  className="text-slate-400 hover:text-white transition-colors cursor-pointer text-left"
                >
                  ITR &amp; GST Filing
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onSelectService('aadhaar-udyam')}
                  className="text-slate-400 hover:text-white transition-colors cursor-pointer text-left"
                >
                  Aadhaar Udyam (MSME)
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onSelectService('food-license')}
                  className="text-slate-400 hover:text-white transition-colors cursor-pointer text-left"
                >
                  Food License (FSSAI)
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4 space-y-3">
            <h3 className="text-sm font-semibold text-white">Courier &amp; Support Desk</h3>
            <ul className="space-y-2 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('courier')}
                  className="text-slate-400 hover:text-white transition-colors cursor-pointer"
                >
                  Track Parcel &amp; Rate List
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('about')}
                  className="text-slate-400 hover:text-white transition-colors cursor-pointer"
                >
                  About Priyanshu Enterprises
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('contact')}
                  className="text-slate-400 hover:text-white transition-colors cursor-pointer"
                >
                  Contact &amp; Directions
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('admin')}
                  className="text-slate-400 hover:text-white transition-colors cursor-pointer"
                >
                  Desk Admin Panel
                </button>
              </li>
              <li className="pt-2">
                <a
                  href={quickWaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-sm font-medium transition-colors"
                >
                  WhatsApp Desk · {CAFE_CONTACT.phoneDisplay}
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} Priyanshu Enterprises. All rights reserved.</p>
          <p>
            Official Citizen Facilitation &amp; Courier Dispatch · {CAFE_CONTACT.email}
          </p>
        </div>
      </div>
    </footer>
  );
}
