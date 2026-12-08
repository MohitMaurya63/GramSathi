import React, { useEffect } from 'react';
import { ShieldCheck, Info, FileLock2, UserCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const Privacy = () => {
  const { i18n } = useTranslation();
  const isHi = i18n.language?.startsWith('hi');

  useEffect(() => {
    document.title = isHi ? "गोपनीयता नीति | ग्रामसाथी" : "Privacy Policy | GramSathi";
    let metaDesc = document.querySelector('meta[name="description"]');
    if (!metaDesc) {
      metaDesc = document.createElement('meta');
      metaDesc.setAttribute('name', 'description');
      document.head.appendChild(metaDesc);
    }
    metaDesc.setAttribute(
      'content',
      isHi
        ? 'जानें कि ग्रामसाथी बुकिंग में उपयोग किए जाने वाले आपके व्यक्तिगत प्रोफ़ाइल डेटा, मोबाइल नंबर और GPS स्थान निर्देशांक की सुरक्षा कैसे करता है।'
        : 'Understand how GramSathi protects your personal profile data, mobile numbers, and GPS location coordinates used in bookings.'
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
          {isHi ? 'गोपनीयता नीति' : 'Privacy Policy'}
        </h1>
        <p className="text-sm text-muted-foreground">
          {isHi
            ? 'अंतिम अपडेट: 15 जून, 2026। यह नीति बताती है कि हम आपकी व्यक्तिगत जानकारी कैसे एकत्र, संग्रहीत और उपयोग करते हैं।'
            : 'Last Updated: June 15, 2026. This policy explains how we collect, store, and utilize your personal information.'}
        </p>
      </section>

      {/* Policy details */}
      <div className="bg-card rounded-2xl border border-border p-6 sm:p-8 space-y-8 text-sm text-slate-700 dark:text-slate-350 leading-relaxed shadow-sm">
        
        <section className="space-y-3">
          <h3 className="text-base font-bold text-slate-900 dark:text-white font-heading flex items-center gap-2">
            <Info size={16} className="text-primary" />
            {isHi ? '1. हम जो जानकारी एकत्र करते हैं' : '1. Information We Collect'}
          </h3>
          <p>
            {isHi
              ? 'ग्रामसाथी खाता पंजीकरण और सेवा बुकिंग के दौरान बुनियादी उपयोगकर्ता पहचान विवरण एकत्र करता है:'
              : 'GramSathi collects basic user identification details during account registration and service booking:'}
          </p>
          <ul className="list-disc pl-5 space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
            <li>
              <strong>{isHi ? 'व्यक्तिगत विवरण:' : 'Personal details:'}</strong>{' '}
              {isHi ? 'पूरा नाम, ईमेल पता और मोबाइल नंबर।' : 'Full Name, Email address, and Mobile number.'}
            </li>
            <li>
              <strong>{isHi ? 'स्थान डेटा:' : 'Location Data:'}</strong>{' '}
              {isHi
                ? 'नजदीकी सेवाएं दिखाने और प्रदाता की यात्रा दूरी की गणना करने के लिए गाँव का नाम, ब्लॉक और सटीक GPS निर्देशांक।'
                : 'Village names, blocks, and precise GPS coordinates to show nearby services and calculate provider travel distance.'}
            </li>
            <li>
              <strong>{isHi ? 'सत्यापन दस्तावेज़ (प्रदाताओं के लिए):' : 'Verification items (for Providers):'}</strong>{' '}
              {isHi ? 'आधार कार्ड नंबर, पैन कार्ड और लिस्टिंग विवरण।' : 'Aadhaar card number, PAN Card, and listing descriptions.'}
            </li>
          </ul>
        </section>

        <section className="space-y-3">
          <h3 className="text-base font-bold text-slate-900 dark:text-white font-heading flex items-center gap-2">
            <FileLock2 size={16} className="text-primary" />
            {isHi ? '2. हम डेटा का उपयोग कैसे करते हैं' : '2. How We Use Data'}
          </h3>
          <p>
            {isHi
              ? 'आपके विवरण का उपयोग केवल ग्रामसाथी पीयर-टू-पीयर निर्देशिका संचालन को सुगम बनाने के लिए किया जाता है:'
              : 'Your details are used strictly for facilitating the GramSathi peer-to-peer directory operations:'}
          </p>
          <ul className="list-disc pl-5 space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
            <li>{isHi ? 'नजदीकी उपयोगकर्ताओं को स्थानीय मानचित्र पर सक्रिय लिस्टिंग दिखाना।' : 'Displaying active listings on the localized map to nearby users.'}</li>
            <li>{isHi ? 'महत्वपूर्ण बुकिंग SMS/FCM सूचनाएं भेजना (Firebase Cloud Messaging का उपयोग करके)।' : 'Sending critical booking SMS/FCM notifications (using Firebase Cloud Messaging).'}</li>
            <li>{isHi ? 'प्लेटफ़ॉर्म रिपोर्ट के लिए बिलिंग कुल और कमीशन प्रतिशत (10%) का एकत्रीकरण करना।' : 'Aggregating billing totals and commission percentages (10%) for platform reports.'}</li>
          </ul>
        </section>

        <section className="space-y-3">
          <h3 className="text-base font-bold text-slate-900 dark:text-white font-heading flex items-center gap-2">
            <UserCheck size={16} className="text-primary" />
            {isHi ? '3. डेटा साझाकरण प्रतिबंध' : '3. Data Sharing Restrictions'}
          </h3>
          <p>
            {isHi
              ? 'हम आपकी गोपनीयता का सम्मान करते हैं। ग्रामसाथी कभी भी आपका व्यक्तिगत विवरण तीसरे पक्ष के विज्ञापनदाताओं को बेचता या किराए पर नहीं देता है। आपका संपर्क नंबर केवल तभी सेवा प्रदाता या उपयोगकर्ता के साथ साझा किया जाता है जब बुकिंग अनुरोध स्वीकार किया जाता है, ताकि सुचारू संवाद सुनिश्चित हो सके।'
              : 'We respect your privacy. GramSathi never sells or rents your personal details to third-party advertisers. Your contact number is shared exclusively with a service provider or user only when a booking request is accepted, ensuring seamless communication.'}
          </p>
        </section>

        <section className="space-y-3">
          <h3 className="text-base font-bold text-slate-900 dark:text-white font-heading flex items-center gap-2">
            <ShieldCheck size={16} className="text-primary" />
            {isHi ? '4. डेटा प्रतिधारण और सुरक्षा' : '4. Data Retention & Security'}
          </h3>
          <p>
            {isHi
              ? 'सभी सत्यापन अपलोड (आधार/पैन) कड़े एक्सेस मापदंडों के साथ Cloudinary और Firebase सर्वर पर सुरक्षित रूप से संग्रहीत हैं। उपयोगकर्ता किसी भी समय support@gramsathi.in पर हमारे सहायता डेस्क से संपर्क करके अपने खाते की प्रोफ़ाइल और सेवा लिस्टिंग को हटाने का अनुरोध कर सकते हैं।'
              : 'All verification uploads (Aadhaar/PAN) are stored securely on Cloudinary and Firebase servers with strict access parameters. Users can request deletion of their account profile and service listings at any time by contacting our support helpdesk at support@gramsathi.in.'}
          </p>
        </section>

      </div>

    </div>
  );
};

export default Privacy;
