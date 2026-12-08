import React from 'react';
import { Phone, MessageCircle } from 'lucide-react';

const QuickContactButtons = ({ phone, serviceName = 'service', providerName = '' }) => {
  if (!phone) return null;

  const digits = String(phone).replace(/\D/g, '');
  if (!digits) return null;

  const waNumber = digits.length === 10 ? `91${digits}` : digits;
  const message = encodeURIComponent(
    `Namaste${providerName ? ` ${providerName} ji` : ''}, maine GramSathi app par aapki ${serviceName} service dekhi. Kya aap available hain?`
  );

  return (
    <div className="flex items-center gap-1.5 shrink-0">
      <a
        href={`tel:${digits}`}
        className="inline-flex items-center justify-center p-2 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20 transition-colors"
        title={`Call ${providerName || 'Provider'}`}
        aria-label="Call Provider"
      >
        <Phone className="w-3.5 h-3.5" />
      </a>
      <a
        href={`https://wa.me/${waNumber}?text=${message}`}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center justify-center p-2 rounded-xl bg-green-500/10 hover:bg-green-500/20 text-green-700 dark:text-green-400 border border-green-500/20 transition-colors"
        title={`WhatsApp ${providerName || 'Provider'}`}
        aria-label="WhatsApp Provider"
      >
        <MessageCircle className="w-3.5 h-3.5" />
      </a>
    </div>
  );
};

export default QuickContactButtons;
