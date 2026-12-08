import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import {
  HelpCircle, Phone, Mail, MapPin, ChevronDown, Sprout,
  ShieldCheck, Send, CheckCircle2
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import Button from '../../components/ui/Button';
import api from '../../api/axios';

const FAQS = [
  {
    qEn: 'How to book Tractor, JCB, or Technicians on GramSathi?',
    aEn: 'Go to the Services tab, select a category (Tractor, JCB, Labour, Electrician, Plumber), choose a provider, and click "Book Now" or use the direct Call / WhatsApp button.',
    qHi: 'ग्रामसाथी पर ट्रैक्टर, जेसीबी या तकनीशियन कैसे बुक करें?',
    aHi: 'सेवाएं (Services) टैब पर जाएं, श्रेणी चुनें (ट्रैक्टर, जेसीबी, मजदूर, इलेक्ट्रीशियन, प्लंबर), सेवा प्रदाता चुनें और "अभी बुक करें" पर क्लिक करें या सीधे कॉल / व्हाट्सएप बटन का उपयोग करें।',
  },
  {
    qEn: 'Does GramSathi charge any extra commission or booking fee?',
    aEn: 'No! GramSathi has zero middleman markup. You pay the provider directly via Cash or UPI after the work is completed.',
    qHi: 'क्या ग्रामसाथी कोई अतिरिक्त कमीशन या बुकिंग शुल्क लेता है?',
    aHi: 'नहीं! ग्रामसाथी पर कोई बिचौलिया शुल्क नहीं है। आप काम पूरा होने के बाद सीधे नकद या यूपीआई से सेवा प्रदाता को भुगतान करते हैं।',
  },
  {
    qEn: 'How do Mandi Bhav and Weather work offline?',
    aEn: 'GramSathi automatically caches your district\'s latest Mandi prices and weather forecast so you can view the last updated rates even with weak network or offline.',
    qHi: 'मंडी भाव और मौसम ऑफ़लाइन कैसे दिखते हैं?',
    aHi: 'ग्रामसाथी आपके जिले के ताज़ा मंडी भाव और मौसम की जानकारी अपने आप सहेज (कैश) कर लेता है, ताकि कम नेटवर्क या ऑफ़लाइन होने पर भी अंतिम अपडेट की गई दरें दिख सकें।',
  },
  {
    qEn: 'Where is Khad-Beej Calculator and Kisan Khata data saved?',
    aEn: 'Kisan Toolkit works 100% offline. Your Kisan Khata data stays safely saved in your mobile/browser and syncs automatically when logged in.',
    qHi: 'खाद-बीज कैलकुलेटर और किसान खाता का डेटा कहां सुरक्षित रहता है?',
    aHi: 'किसान टूलकिट 100% ऑफ़लाइन काम करता है। आपका किसान खाता डेटा आपके मोबाइल/ब्राउज़र में सुरक्षित रहता है और लॉगिन करने पर अपने आप सिंक हो जाता है।',
  },
  {
    qEn: 'Can I register my Tractor, JCB, or skill on GramSathi?',
    aEn: 'Yes! Log in with a Provider account to list your Tractor, JCB, or technician profile and receive booking requests directly.',
    qHi: 'क्या मैं अपना ट्रैक्टर, जेसीबी या कौशल ग्रामसाथी पर पंजीकृत कर सकता हूं?',
    aHi: 'हां! सेवा प्रदाता (Provider) खाते से लॉगिन करके आप अपना ट्रैक्टर, जेसीबी या तकनीशियन प्रोफ़ाइल जोड़ सकते हैं और सीधे बुकिंग अनुरोध प्राप्त कर सकते हैं।',
  },
];

const HelpSupport = () => {
  const { i18n } = useTranslation();
  const isHi = i18n.language?.startsWith('hi');
  const [openIdx, setOpenIdx] = useState(0);
  const [form, setForm] = useState({ name: '', phone: '', message: '' });
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    document.title = isHi ? 'सहायता, सवाल-जवाब और सपोर्ट | ग्रामसाथी' : 'Help, FAQ & Support | GramSathi';
  }, [isHi]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.message.trim()) return;
    try {
      await api.post('/support', {
        name: form.name.trim(),
        phone: form.phone.trim(),
        message: form.message.trim(),
      });
      setSubmitted(true);
      toast.success(isHi ? 'संदेश सहेजा गया! हमारी किसान सहायता टीम जल्द आपसे संपर्क करेगी।' : 'Message saved! Our Kisan Support team will reach out.');
      setForm({ name: '', phone: '', message: '' });
    } catch {
      toast.error(isHi ? 'अभी संदेश नहीं भेजा जा सका। कृपया किसान हेल्पलाइन 1551 पर कॉल करें।' : 'Could not send right now. Please call Kisan Helpline 1551.');
    }
  };

  return (
    <div className="space-y-3">
      {/* About GramSathi Compact Banner */}
      <section className="bg-gradient-to-br from-emerald-600 to-teal-700 text-white rounded-2xl p-3 sm:px-4 sm:py-3 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
                <Sprout className="w-4 h-4" />
              </div>
              <div>
                <h1 className="text-sm sm:text-base font-extrabold leading-tight">
                  {isHi ? 'ग्रामसाथी के बारे में और सहायता' : 'About GramSathi & Support'}
                </h1>
                <p className="text-[10px] text-emerald-100">
                  {isHi ? 'ग्रामीण भारत का डिजिटल ग्राम साथी' : 'Digital Village Companion for Rural India'}
                </p>
              </div>
            </div>
            <p className="text-[11px] text-emerald-50/90 leading-snug mt-1.5 line-clamp-2 max-w-2xl">
              {isHi
                ? 'ग्रामसाथी ग्रामीण समुदायों को सीधे स्थानीय मशीनरी मालिकों, कृषि मजदूरों, तकनीशियनों, लाइव मंडी भाव, मौसम, एआई फसल सलाह और सरकारी योजनाओं से जोड़ता है।'
                : 'GramSathi connects rural communities directly with local machinery owners, farm labour, technicians, live mandi prices, weather, AI crop advisory, and government schemes.'}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-1.5 shrink-0 lg:w-[360px]">
            <div className="bg-white/10 rounded-xl px-2 py-1.5 text-center">
              <div className="text-[11px] font-black leading-tight">{isHi ? '0% कमीशन' : '0% Commission'}</div>
              <div className="text-[9px] text-emerald-100">{isHi ? 'सीधा नकद/यूपीआई' : 'Direct Cash/UPI'}</div>
            </div>
            <div className="bg-white/10 rounded-xl px-2 py-1.5 text-center">
              <div className="text-[11px] font-black leading-tight">{isHi ? 'सत्यापित स्थानीय' : 'Verified Local'}</div>
              <div className="text-[9px] text-emerald-100">{isHi ? 'विश्वसनीय प्रदाता' : 'Trusted Providers'}</div>
            </div>
            <div className="bg-white/10 rounded-xl px-2 py-1.5 text-center">
              <div className="text-[11px] font-black leading-tight">{isHi ? 'हिंदी + ऑफ़लाइन' : 'Hindi + Offline'}</div>
              <div className="text-[9px] text-emerald-100">{isHi ? 'गांवों के लिए' : 'Built for Villages'}</div>
            </div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-3">
        {/* Compact FAQ Accordion */}
        <section className="lg:col-span-3 bg-card rounded-2xl border border-border p-4 shadow-xs space-y-2">
          <h2 className="text-xs font-extrabold uppercase tracking-wide text-foreground flex items-center gap-1.5 border-b border-border/60 pb-2">
            <HelpCircle className="w-3.5 h-3.5 text-primary" />
            {isHi ? 'अक्सर पूछे जाने वाले सवाल (सवाल-जवाब)' : 'Frequently Asked Questions'}
          </h2>

          <div className="divide-y divide-border/60">
            {FAQS.map((item, idx) => {
              const isOpen = openIdx === idx;
              return (
                <div key={idx} className="py-2 first:pt-0 last:pb-0">
                  <button
                    type="button"
                    onClick={() => setOpenIdx(isOpen ? -1 : idx)}
                    className="w-full flex items-center justify-between gap-2 text-left py-1 cursor-pointer"
                  >
                    <span className="text-xs font-bold text-foreground">{isHi ? item.qHi : item.qEn}</span>
                    <ChevronDown className={`w-3.5 h-3.5 text-muted-foreground shrink-0 transition-transform ${isOpen ? 'rotate-180 text-primary' : ''}`} />
                  </button>
                  {isOpen && (
                    <p className="text-[11px] text-muted-foreground leading-relaxed pt-1 pb-1">
                      {isHi ? item.aHi : item.aEn}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Contact & Helplines */}
        <section className="lg:col-span-2 bg-card rounded-2xl border border-border p-4 shadow-xs space-y-3">
          <h2 className="text-xs font-extrabold uppercase tracking-wide text-foreground flex items-center gap-1.5 border-b border-border/60 pb-2">
            <ShieldCheck className="w-3.5 h-3.5 text-primary" />
            {isHi ? 'किसान सहायता केंद्र' : 'Kisan Support Desk'}
          </h2>

          <div className="space-y-1.5 text-xs">
            <a href="tel:1551" className="flex items-center gap-2 p-2 rounded-xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 font-bold hover:bg-emerald-500/15 transition-colors">
              <Phone className="w-3.5 h-3.5 shrink-0" /> {isHi ? 'किसान कॉल सेंटर: 1551' : 'Kisan Call Center: 1551'}
            </a>
            <a href="mailto:support@gramsathi.in" className="flex items-center gap-2 p-2 rounded-xl bg-secondary text-foreground font-medium hover:bg-accent transition-colors">
              <Mail className="w-3.5 h-3.5 shrink-0 text-muted-foreground" /> support@gramsathi.in
            </a>
            <div className="flex items-center gap-2 p-2 rounded-xl bg-secondary text-muted-foreground">
              <MapPin className="w-3.5 h-3.5 shrink-0" /> {isHi ? 'ग्रामीण डिजिटल हेल्पडेस्क, उत्तर प्रदेश' : 'Rural Digital Helpdesk, Uttar Pradesh'}
            </div>
          </div>

          {submitted ? (
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-center space-y-1">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 mx-auto" />
              <p className="text-xs font-bold text-foreground">{isHi ? 'संदेश भेजा गया!' : 'Message Sent!'}</p>
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="text-[11px] font-bold text-primary hover:underline cursor-pointer"
              >
                {isHi ? 'एक और संदेश भेजें' : 'Send another message'}
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-2 pt-1 border-t border-border/60">
              <input
                type="text"
                placeholder={isHi ? 'आपका नाम' : 'Your Name'}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-2.5 py-1.5 bg-background border border-border rounded-xl text-xs text-foreground focus:ring-2 focus:ring-primary/40 focus:outline-none"
                required
              />
              <input
                type="tel"
                placeholder={isHi ? 'मोबाइल नंबर (वैकल्पिक)' : 'Mobile Number (Optional)'}
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full px-2.5 py-1.5 bg-background border border-border rounded-xl text-xs text-foreground focus:ring-2 focus:ring-primary/40 focus:outline-none"
              />
              <textarea
                rows={2}
                placeholder={isHi ? 'हम आपकी क्या सहायता कर सकते हैं?' : 'How can we help you?'}
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                className="w-full px-2.5 py-1.5 bg-background border border-border rounded-xl text-xs text-foreground focus:ring-2 focus:ring-primary/40 focus:outline-none resize-none"
                required
              />
              <Button type="submit" size="sm" className="w-full text-xs flex items-center justify-center gap-1.5">
                <Send className="w-3 h-3" /> {isHi ? 'संदेश भेजें' : 'Send Message'}
              </Button>
            </form>
          )}
        </section>
      </div>
    </div>
  );
};

export default HelpSupport;
