import React, { useEffect } from 'react';
import { Info, Gavel, Scale, AlertTriangle } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const Terms = () => {
  const { i18n } = useTranslation();
  const isHi = i18n.language?.startsWith('hi');

  useEffect(() => {
    document.title = isHi ? "नियम एवं शर्तें | ग्रामसाथी" : "Terms & Conditions | GramSathi";
    let metaDesc = document.querySelector('meta[name="description"]');
    if (!metaDesc) {
      metaDesc = document.createElement('meta');
      metaDesc.setAttribute('name', 'description');
      document.head.appendChild(metaDesc);
    }
    metaDesc.setAttribute(
      'content',
      isHi
        ? 'ग्रामसाथी की सेवा की शर्तें पढ़ें, जिनमें बुकिंग नियम, बिलिंग दायित्व और प्लेटफ़ॉर्म देयता मापदंड शामिल हैं।'
        : 'Read the terms of service of GramSathi, including booking rules, billing obligations, and platform liability parameters.'
    );
  }, [isHi]);

  return (
    <div className="space-y-12 max-w-4xl mx-auto p-4 sm:p-6 lg:p-8 animate-in fade-in duration-300">
      
      {/* Header */}
      <section className="text-center space-y-4 max-w-xl mx-auto">
        <div className="inline-flex items-center rounded-full px-3 py-1 text-xs font-bold text-slate-700 bg-slate-50 border border-slate-100 dark:bg-slate-950/20 dark:text-slate-400 dark:border-sky-900/30 uppercase tracking-wider">
          {isHi ? 'कानूनी शर्तें' : 'Legal Terms'}
        </div>
        <h1 className="text-4xl font-extrabold text-foreground tracking-tight font-heading">
          {isHi ? 'नियम एवं शर्तें' : 'Terms & Conditions'}
        </h1>
        <p className="text-sm text-muted-foreground">
          {isHi
            ? 'अंतिम अपडेट: 15 जून, 2026। हमारी बुकिंग सेवाओं का उपयोग करने से पहले कृपया इन शर्तों को ध्यानपूर्वक पढ़ें।'
            : 'Last Updated: June 15, 2026. Please read these terms carefully before utilizing our booking services.'}
        </p>
      </section>

      {/* Terms details */}
      <div className="bg-card rounded-2xl border border-border p-6 sm:p-8 space-y-8 text-sm text-slate-700 dark:text-slate-350 leading-relaxed shadow-sm">
        
        <section className="space-y-3">
          <h3 className="text-base font-bold text-slate-900 dark:text-white font-heading flex items-center gap-2">
            <Gavel size={16} className="text-primary" />
            {isHi ? '1. शर्तों की स्वीकृति' : '1. Acceptance of Terms'}
          </h3>
          <p>
            {isHi
              ? 'ग्रामसाथी पर खाता बनाकर, मशीनरी पंजीकृत करके, या सेवा प्रदाता को बुक करके, आप इन शर्तों, हमारी गोपनीयता नीति और किसी भी क्षेत्रीय प्रशासनिक दिशानिर्देशों का पालन करने के लिए सहमत होते हैं। यदि आप किसी भी खंड से असहमत हैं, तो कृपया एप्लिकेशन का उपयोग बंद कर दें।'
              : 'By creating an account, registering machinery, or booking a provider on GramSathi, you agree to comply with these terms, our Privacy Policy, and any regional administrative guidelines. If you disagree with any clause, please terminate usage of the application.'}
          </p>
        </section>

        <section className="space-y-3">
          <h3 className="text-base font-bold text-slate-900 dark:text-white font-heading flex items-center gap-2">
            <Scale size={16} className="text-primary" />
            {isHi ? '2. प्लेटफ़ॉर्म और कमीशन नियम' : '2. Platform & Commission Rules'}
          </h3>
          <p>
            {isHi
              ? 'ग्रामसाथी खोज को सुगम बनाने वाले पीयर-टू-पीयर मार्केटप्लेस के रूप में कार्य करता है:'
              : 'GramSathi acts as a peer-to-peer marketplace facilitating discovery:'}
          </p>
          <ul className="list-disc pl-5 space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
            <li>
              <strong>{isHi ? 'सेवा भुगतान:' : 'Service Payout:'}</strong>{' '}
              {isHi ? 'ग्राहक नकद या UPI के माध्यम से सीधे प्रदाताओं को भुगतान करते हैं।' : 'Customers pay providers directly via cash or UPI.'}
            </li>
            <li>
              <strong>{isHi ? 'कमीशन:' : 'Commissions:'}</strong>{' '}
              {isHi
                ? 'प्रदाता सहमत हैं कि प्लेटफ़ॉर्म पूर्ण किए गए कार्यों पर स्वचालित रूप से 10% कमीशन की गणना और कटौती करता है।'
                : 'Providers agree that the platform automatically calculates and deducts a 10% commission on completed jobs.'}
            </li>
            <li>
              <strong>{isHi ? 'रेटिंग की निष्ठा:' : 'Ratings integrity:'}</strong>{' '}
              {isHi
                ? 'उपयोगकर्ता ईमानदार समीक्षाएं लिखने और डुप्लिकेट या स्पैम रेटिंग सबमिट न करने के लिए सहमत हैं।'
                : 'Users agree to write honest reviews and not submit duplicate or spam ratings.'}
            </li>
          </ul>
        </section>

        <section className="space-y-3">
          <h3 className="text-base font-bold text-slate-900 dark:text-white font-heading flex items-center gap-2">
            <AlertTriangle size={16} className="text-primary" />
            {isHi ? '3. देयता की सीमा' : '3. Limitation of Liability'}
          </h3>
          <p>
            {isHi
              ? 'ग्रामसाथी सीधे मशीनरी का मालिक नहीं है या दिहाड़ी मजदूरों को नियुक्त नहीं करता है। हम निम्नलिखित के लिए उत्तरदायी नहीं हैं:'
              : 'GramSathi does not directly own machinery or employ day laborers. We are not liable for:'}
          </p>
          <ul className="list-disc pl-5 space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
            <li>{isHi ? 'सेवा निष्पादन के दौरान उपकरण ऑपरेटरों द्वारा संपत्ति या फसलों को हुई कोई भी क्षति।' : 'Any damage caused to property or crops by equipment operators during service execution.'}</li>
            <li>{isHi ? 'ग्राहकों और प्रदाताओं के बीच समय-निर्धारण में देरी, काम रद्द होना या भुगतान विवाद।' : 'Scheduling delays, work cancellations, or payment disputes between customers and providers.'}</li>
            <li>{isHi ? 'तकनीकी इलेक्ट्रिकल, प्लंबिंग या जेसीबी संचालन के दौरान हुई कोई भी शारीरिक चोट।' : 'Any physical injury sustained during technical electrical, plumbing, or JCB operations.'}</li>
          </ul>
        </section>

        <section className="space-y-3">
          <h3 className="text-base font-bold text-slate-900 dark:text-white font-heading flex items-center gap-2">
            <Info size={16} className="text-primary" />
            {isHi ? '4. खाता निलंबन' : '4. Account Suspensions'}
          </h3>
          <p>
            {isHi
              ? 'हम उन उपयोगकर्ताओं या प्रदाताओं को निलंबित या प्रतिबंधित करने का अधिकार सुरक्षित रखते हैं जो नियमों का उल्लंघन करते हैं, बिना कारण के बार-बार बुकिंग रद्द करते हैं, गलत आधार विवरण सबमिट करते हैं, या समुदाय के अन्य सदस्यों के साथ दुर्व्यवहार करते हैं।'
              : 'We reserve the right to suspend or ban users or providers who violate code rules, repeatedly cancel bookings without cause, submit false Aadhaar details, or abuse other community members.'}
          </p>
        </section>

      </div>

    </div>
  );
};

export default Terms;
