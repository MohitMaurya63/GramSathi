import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { fetchTractors } from '../../redux/tractorSlice';
import { fetchJCBs } from '../../redux/jcbSlice';
import { fetchLabours } from '../../redux/labourSlice';
import { fetchElectricians } from '../../redux/electricianSlice';
import { fetchPlumbers } from '../../redux/plumberSlice';
import AdvancedSearchFilters from '../../components/common/AdvancedSearchFilters';
import Button from '../../components/ui/Button';
import VerificationBadge from '../../components/common/VerificationBadge';
import QuickContactButtons from '../../components/common/QuickContactButtons';
import {
  Tractor, LoaderPinwheel, HardHat, Zap, Wrench,
  MapPin, Star, Briefcase, SlidersHorizontal, X
} from 'lucide-react';
import api from '../../api/axios';
import { SERVICE_ICON_MAP } from '../../utils/serviceIcons';

const SERVICE_TABS = [
  {
    id: 'tractor',
    label: 'Tractor',
    hindi: 'ट्रैक्टर',
    icon: Tractor,
    priceLabel: 'Rate / Hour (₹)',
    priceLabelHi: 'दर / घंटा (₹)',
    unit: '/hr',
    unitHi: '/घंटा',
    badgeClass: 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20',
    cta: 'Book Tractor',
    ctaHi: 'ट्रैक्टर बुक करें',
  },
  {
    id: 'jcb',
    label: 'JCB',
    hindi: 'जेसीबी',
    icon: LoaderPinwheel,
    priceLabel: 'Rate / Hour (₹)',
    priceLabelHi: 'दर / घंटा (₹)',
    unit: '/hr',
    unitHi: '/घंटा',
    badgeClass: 'bg-yellow-500/10 text-yellow-700 dark:text-yellow-400 border-yellow-500/20',
    cta: 'Book JCB',
    ctaHi: 'जेसीबी बुक करें',
  },
  {
    id: 'labour',
    label: 'Labour',
    hindi: 'मजदूर',
    icon: HardHat,
    priceLabel: 'Daily Rate (₹)',
    priceLabelHi: 'दैनिक दर (₹)',
    unit: '/day',
    unitHi: '/दिन',
    badgeClass: 'bg-sky-500/10 text-sky-700 dark:text-sky-400 border-sky-500/20',
    cta: 'Hire Labour',
    ctaHi: 'मजदूर बुलाएं',
  },
  {
    id: 'electrician',
    label: 'Electrician',
    hindi: 'इलेक्ट्रीशियन',
    icon: Zap,
    priceLabel: 'Visit Charge (₹)',
    priceLabelHi: 'विजिट शुल्क (₹)',
    unit: '/visit',
    unitHi: '/विजिट',
    badgeClass: 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 border-indigo-500/20',
    cta: 'Book Now',
    ctaHi: 'अभी बुक करें',
  },
  {
    id: 'plumber',
    label: 'Plumber',
    hindi: 'प्लंबर',
    icon: Wrench,
    priceLabel: 'Visit Charge (₹)',
    priceLabelHi: 'विजिट शुल्क (₹)',
    unit: '/visit',
    unitHi: '/विजिट',
    badgeClass: 'bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/20',
    cta: 'Book Now',
    ctaHi: 'अभी बुक करें',
  },
];

const ServiceHub = ({ initialTab }) => {
  const { i18n } = useTranslation();
  const isHi = i18n.language?.startsWith('hi');
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [showFiltersMobile, setShowFiltersMobile] = useState(false);
  const [dynamicCategories, setDynamicCategories] = useState([]);
  const [dynamicListings, setDynamicListings] = useState([]);
  const [loadingDynamic, setLoadingDynamic] = useState(false);

  useEffect(() => {
    api
      .get('/dynamic-services/categories')
      .then((res) => setDynamicCategories(res.data?.data || []))
      .catch(() => {});
  }, []);

  const allTabs = [
    ...SERVICE_TABS,
    ...dynamicCategories.map((cat) => ({
      id: `dyn_${cat.slug}`,
      categoryId: cat._id,
      isDynamic: true,
      label: cat.name,
      hindi: cat.hindiName || cat.name,
      icon: SERVICE_ICON_MAP[cat.icon] || Wrench,
      priceLabel: `Rate (${cat.rateUnit || '/visit'})`,
      priceLabelHi: `दर (${cat.rateUnit || '/विजिट'})`,
      unit: cat.rateUnit || '/visit',
      unitHi: cat.rateUnit || '/विजिट',
      badgeClass: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20',
      cta: 'Call Provider',
      ctaHi: 'प्रदाता को कॉल करें',
    })),
  ];

  const tabFromUrl = searchParams.get('tab');
  const requestedTab = tabFromUrl || initialTab;
  const activeTabId = allTabs.some((t) => t.id === requestedTab) ? requestedTab : 'tractor';

  const activeTab = allTabs.find((t) => t.id === activeTabId) || SERVICE_TABS[0];

  const { tractors, loading: loadingTractors } = useSelector((state) => state.tractor);
  const { jcbs, loading: loadingJCBs } = useSelector((state) => state.jcb);
  const { labours, loading: loadingLabours } = useSelector((state) => state.labour);
  const { electricians, loading: loadingElectricians } = useSelector((state) => state.electrician);
  const { plumbers, loading: loadingPlumbers } = useSelector((state) => state.plumber);

  const [filters, setFilters] = useState({
    state: searchParams.get('state') || '',
    district: searchParams.get('district') || '',
    block: searchParams.get('block') || '',
    village: searchParams.get('village') || '',
    minPrice: 0,
    maxPrice: 5000,
    minRating: 0,
    isAvailable: '',
  });

  const loadCategory = async (catId, currentFilters = filters) => {
    const dynTab = allTabs.find((t) => t.id === catId && t.isDynamic);
    if (dynTab) {
      try {
        setLoadingDynamic(true);
        const params = { category: dynTab.categoryId };
        if (currentFilters.state) params.state = currentFilters.state;
        if (currentFilters.district) params.district = currentFilters.district;
        if (currentFilters.village) params.village = currentFilters.village;
        if (currentFilters.minPrice) params.minPrice = currentFilters.minPrice;
        if (currentFilters.maxPrice) params.maxPrice = currentFilters.maxPrice;
        if (currentFilters.minRating) params.minRating = currentFilters.minRating;
        if (currentFilters.isAvailable) params.isAvailable = currentFilters.isAvailable;
        const res = await api.get('/dynamic-services/listings', { params });
        setDynamicListings(res.data?.data || []);
      } catch {
        setDynamicListings([]);
      } finally {
        setLoadingDynamic(false);
      }
      return;
    }

    switch (catId) {
      case 'tractor':
        dispatch(fetchTractors(currentFilters));
        break;
      case 'jcb':
        dispatch(fetchJCBs(currentFilters));
        break;
      case 'labour':
        dispatch(fetchLabours(currentFilters));
        break;
      case 'electrician':
        dispatch(fetchElectricians(currentFilters));
        break;
      case 'plumber':
        dispatch(fetchPlumbers(currentFilters));
        break;
      default:
        break;
    }
  };

  useEffect(() => {
    document.title = isHi
      ? `${activeTab.hindi || activeTab.label} सेवाएं | ग्रामसाथी`
      : `${activeTab.label} Services | GramSathi`;
    loadCategory(activeTabId, filters);
  }, [activeTabId, dynamicCategories.length, isHi]);

  const handleTabSwitch = (tabId) => {
    const next = new URLSearchParams(searchParams);
    next.set('tab', tabId);
    setSearchParams(next, { replace: true });
  };

  const handleSearch = () => {
    loadCategory(activeTabId, filters);
    setShowFiltersMobile(false);
  };

  // Normalize items across all 5 categories
  const { items, loading } = (() => {
    switch (activeTabId) {
      case 'tractor':
        return {
          loading: loadingTractors,
          items: (tractors || []).map((t) => ({
            id: t._id,
            name: t.owner?.name || (isHi ? 'ट्रैक्टर मालिक' : 'Tractor Owner'),
            verified: t.owner?.verification?.status === 'approved',
            tag: t.tractorType || (isHi ? 'ट्रैक्टर' : 'Tractor'),
            subtitle: t.brand ? (isHi ? `ब्रांड: ${t.brand}` : `Brand: ${t.brand}`) : null,
            village: t.village,
            rating: t.rating,
            price: t.ratePerHour,
            phone: t.owner?.phone || t.phone,
            isAvailable: t.isAvailable,
            vacationMode: t.availability?.vacationMode,
            onBook: () => navigate(`/tractors/book/${t._id}`, { state: { provider: t } }),
          })),
        };
      case 'jcb':
        return {
          loading: loadingJCBs,
          items: (jcbs || []).map((j) => ({
            id: j._id,
            name: j.owner?.name || (isHi ? 'जेसीबी ऑपरेटर' : 'JCB Operator'),
            verified: j.owner?.verification?.status === 'approved',
            tag: j.jcbType || (isHi ? 'स्टैंडर्ड जेसीबी' : 'Standard JCB'),
            subtitle: null,
            village: j.village,
            rating: j.rating,
            price: j.ratePerHour,
            phone: j.owner?.phone || j.phone,
            isAvailable: j.isAvailable,
            vacationMode: j.availability?.vacationMode,
            onBook: () => navigate(`/jcb/book/${j._id}`, { state: { provider: j } }),
          })),
        };
      case 'labour':
        return {
          loading: loadingLabours,
          items: (labours || []).map((l) => ({
            id: l._id,
            name: l.user?.name || (isHi ? 'श्रमिक' : 'Worker'),
            verified: l.user?.verification?.status === 'approved',
            tag: l.skillType || (isHi ? 'कृषि मजदूर' : 'Farm Labour'),
            subtitle: l.experienceYears ? (isHi ? `${l.experienceYears} वर्ष अनुभव` : `${l.experienceYears} yrs exp.`) : null,
            village: l.village,
            rating: l.rating,
            price: l.dailyRate,
            phone: l.user?.phone || l.phone,
            isAvailable: l.isAvailable,
            vacationMode: l.availability?.vacationMode,
            onBook: () => navigate(`/labour/hire/${l._id}`, { state: { labour: l } }),
          })),
        };
      case 'electrician':
        return {
          loading: loadingElectricians,
          items: (electricians || []).map((e) => ({
            id: e._id,
            name: e.user?.name || (isHi ? 'इलेक्ट्रीशियन' : 'Electrician'),
            verified: e.user?.verification?.status === 'approved',
            tag: e.specialization || (isHi ? 'सामान्य इलेक्ट्रीशियन' : 'General Electrician'),
            subtitle: e.experienceYears ? (isHi ? `${e.experienceYears} वर्ष अनुभव` : `${e.experienceYears} yrs exp.`) : null,
            village: e.village,
            rating: e.rating,
            price: e.visitCharge,
            phone: e.user?.phone || e.phone,
            isAvailable: e.isAvailable,
            vacationMode: e.availability?.vacationMode,
            onBook: () => navigate(`/electricians/book/${e._id}`, { state: { provider: e } }),
          })),
        };
      case 'plumber':
        return {
          loading: loadingPlumbers,
          items: (plumbers || []).map((p) => ({
            id: p._id,
            name: p.user?.name || (isHi ? 'प्लंबर' : 'Plumber'),
            verified: p.user?.verification?.status === 'approved',
            tag: p.specialization || (isHi ? 'सामान्य प्लंबिंग' : 'General Plumbing'),
            subtitle: p.experienceYears ? (isHi ? `${p.experienceYears} वर्ष अनुभव` : `${p.experienceYears} yrs exp.`) : null,
            village: p.village,
            rating: p.rating,
            price: p.visitCharge,
            phone: p.user?.phone || p.phone,
            isAvailable: p.isAvailable,
            vacationMode: p.availability?.vacationMode,
            onBook: () => navigate(`/plumbers/book/${p._id}`, { state: { provider: p } }),
          })),
        };
      default:
        if (activeTab?.isDynamic) {
          return {
            loading: loadingDynamic,
            items: (dynamicListings || []).map((d) => ({
              id: d._id,
              name: d.providerName || d.owner?.name || d.title,
              verified: d.owner?.verification?.status === 'approved',
              tag: d.title,
              subtitle: d.experienceYears ? (isHi ? `${d.experienceYears} वर्ष अनुभव` : `${d.experienceYears} yrs exp.`) : d.description || null,
              village: [d.village, d.district].filter(Boolean).join(', '),
              rating: d.rating,
              price: d.rate,
              phone: d.mobile || d.owner?.mobile,
              isAvailable: d.isAvailable,
              vacationMode: false,
              onBook: () => {
                const phone = d.mobile || d.owner?.mobile;
                if (phone) window.location.href = `tel:${phone}`;
              },
            })),
          };
        }
        return { items: [], loading: false };
    }
  })();

  const activeTabDisplay = isHi ? (activeTab.hindi || activeTab.label) : activeTab.label;

  return (
    <div className="space-y-3">
      {/* Compact Header & Unified Category Tabs */}
      <div className="bg-card rounded-2xl border border-border p-3.5 shadow-xs space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h1 className="text-base sm:text-lg font-extrabold text-foreground leading-tight">
              {isHi ? 'ग्रामीण सेवाएं बाज़ार' : 'Village Services Marketplace'}
            </h1>
            <p className="text-[11px] text-muted-foreground">
              {isHi
                ? 'सत्यापित स्थानीय मशीनरी और तकनीशियन सीधे बुक करें — शून्य बिचौलिया शुल्क'
                : 'Book verified local machinery & technicians directly — zero middleman fees'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowFiltersMobile((v) => !v)}
            className="md:hidden inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-secondary border border-border text-xs font-bold text-foreground cursor-pointer"
          >
            {showFiltersMobile ? <X className="w-3.5 h-3.5" /> : <SlidersHorizontal className="w-3.5 h-3.5" />}
            {isHi ? 'फ़िल्टर' : 'Filters'}
          </button>
        </div>

        {/* Category Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {allTabs.map((tab) => {
            const Icon = tab.icon;
            const active = tab.id === activeTabId;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleTabSwitch(tab.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap border transition-all cursor-pointer ${
                  active
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                    : 'bg-secondary/70 text-muted-foreground border-border/60 hover:text-foreground hover:bg-accent'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{isHi ? (tab.hindi || tab.label) : tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Content Layout */}
      <div className="flex flex-col md:flex-row gap-2.5">
        <aside className={`w-full md:w-60 shrink-0 ${showFiltersMobile ? 'block' : 'hidden md:block'}`}>
          <AdvancedSearchFilters
            filters={filters}
            setFilters={setFilters}
            onSearch={handleSearch}
            priceLabel={isHi ? activeTab.priceLabelHi : activeTab.priceLabel}
          />
        </aside>

        <main className="flex-1 min-w-0">
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="bg-card rounded-2xl border border-border p-4 animate-pulse space-y-3">
                  <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-2/3" />
                  <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded w-1/2" />
                  <div className="h-8 bg-slate-200 dark:bg-slate-800 rounded-xl w-full" />
                </div>
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="py-12 text-center bg-card rounded-2xl border border-dashed border-border space-y-1">
              <p className="text-xs font-bold text-foreground">
                {isHi ? `कोई ${activeTabDisplay} प्रदाता नहीं मिला` : `No ${activeTabDisplay} providers found`}
              </p>
              <p className="text-[11px] text-muted-foreground">
                {isHi
                  ? 'अधिक प्रदाता देखने के लिए स्थान या मूल्य फ़िल्टर हटाकर देखें।'
                  : 'Try clearing location or price filters to view more providers.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {items.map((item) => (
                <article
                  key={item.id}
                  className="bg-card rounded-2xl shadow-xs border border-border overflow-hidden hover:border-primary/40 hover:shadow-md transition-all flex flex-col"
                >
                  <div className="p-3.5 flex-1 space-y-2.5">
                    <div className="flex justify-between items-start gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <h2 className="text-sm font-bold text-foreground truncate">{item.name}</h2>
                          {item.verified && <VerificationBadge />}
                        </div>
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold mt-1 border ${activeTab.badgeClass}`}>
                          {item.tag}
                        </span>
                      </div>
                      <div className="flex items-center bg-amber-500/10 px-2 py-0.5 rounded-lg text-amber-600 dark:text-amber-400 border border-amber-500/20 shrink-0">
                        <Star className="w-3 h-3 fill-current mr-0.5" />
                        <span className="text-[11px] font-bold">{item.rating || (isHi ? 'नया' : 'New')}</span>
                      </div>
                    </div>

                    <div className="space-y-1 text-xs text-muted-foreground">
                      <div className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-primary/70 shrink-0" />
                        <span className="truncate">{item.village || (isHi ? 'स्थानीय क्षेत्र' : 'Local Area')}</span>
                      </div>
                      {item.subtitle && (
                        <div className="flex items-center gap-1.5 text-[11px]">
                          <Briefcase className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                          <span className="truncate">{item.subtitle}</span>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <div className="text-base font-black text-primary">
                        ₹{item.price || '—'}
                        <span className="text-[10px] font-medium text-muted-foreground">
                          {isHi ? activeTab.unitHi : activeTab.unit}
                        </span>
                      </div>
                      {item.vacationMode && (
                        <span className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase bg-amber-500/10 text-amber-600 border border-amber-500/20">
                          {isHi ? 'अवकाश पर' : 'On Vacation'}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="p-2.5 bg-accent/30 border-t border-border flex items-center gap-2">
                    <Button
                      size="sm"
                      className="flex-1 shadow-none text-xs"
                      variant={item.isAvailable && !item.vacationMode ? 'primary' : 'secondary'}
                      disabled={!item.isAvailable || item.vacationMode}
                      onClick={item.onBook}
                    >
                      {item.vacationMode
                        ? (isHi ? 'अवकाश पर' : 'On Vacation')
                        : item.isAvailable
                          ? (isHi ? activeTab.ctaHi : activeTab.cta)
                          : (isHi ? 'अनुपलब्ध' : 'Unavailable')}
                    </Button>
                    <QuickContactButtons
                      phone={item.phone}
                      serviceName={activeTabDisplay}
                      providerName={item.name}
                    />
                  </div>
                </article>
              ))}
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default ServiceHub;
