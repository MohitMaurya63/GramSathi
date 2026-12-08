import React, { useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ShoppingBag, Store, Tag } from 'lucide-react';
import MarketplacePage from './MarketplacePage';
import LivestockMarket from './LivestockMarket';

const TABS = [
  { id: 'products', label: 'Krishi & Local Products', hindi: 'फसल, बीज व स्थानीय सामान', icon: ShoppingBag },
  { id: 'livestock', label: 'Pashu Bazaar', hindi: 'पशु बाजार (गाय, भैंस व बकरी)', icon: Tag },
];

const GramBazaar = ({ initialTab = 'products' }) => {
  const { i18n } = useTranslation();
  const isHi = i18n.language?.startsWith('hi');
  const [searchParams, setSearchParams] = useSearchParams();
  const tabFromUrl = searchParams.get('tab');
  const activeTab = tabFromUrl === 'livestock' || tabFromUrl === 'products' ? tabFromUrl : initialTab;

  useEffect(() => {
    if (isHi) {
      document.title = activeTab === 'livestock'
        ? 'ग्राम बाजार — पशु बाजार | ग्रामसाथी'
        : 'ग्राम बाजार — स्थानीय बाज़ार | ग्रामसाथी';
    } else {
      document.title = activeTab === 'livestock'
        ? 'Gram Bazaar — Pashu Bazaar | GramSathi'
        : 'Gram Bazaar — Local Marketplace | GramSathi';
    }
  }, [activeTab, isHi]);

  const handleTabChange = (tabId) => {
    const next = new URLSearchParams(searchParams);
    next.set('tab', tabId);
    setSearchParams(next, { replace: true });
  };

  return (
    <div className="space-y-3">
      {/* Unified Gram Bazaar Header & Tabs */}
      <div className="bg-card rounded-2xl border border-border p-3.5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-orange-500 to-rose-600 text-white flex items-center justify-center shrink-0">
            <Store className="w-4.5 h-4.5" />
          </div>
          <div>
            <h1 className="text-base font-extrabold text-foreground leading-tight">
              {isHi ? 'ग्राम बाजार' : 'Gram Bazaar'}
            </h1>
            <p className="text-[11px] text-muted-foreground">
              {isHi
                ? 'अपने गांव में सीधे स्थानीय कृषि उपज, बीज, उपकरण और पशु खरीदें व बेचें'
                : 'Buy & sell local farm produce, seeds, equipment & livestock directly in your village'}
            </p>
          </div>
        </div>

        <div className="inline-flex p-1 rounded-xl bg-secondary border border-border self-start sm:self-auto">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleTabChange(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                  active
                    ? 'bg-background text-primary shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {Icon ? <Icon className="w-3.5 h-3.5" /> : <span className="text-sm leading-none">{tab.emoji}</span>}
                <span>{isHi ? tab.hindi : tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Tab Content */}
      <div>
        {activeTab === 'livestock' ? <LivestockMarket /> : <MarketplacePage />}
      </div>
    </div>
  );
};

export default GramBazaar;
