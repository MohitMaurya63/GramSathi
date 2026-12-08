import {
  Wrench, Truck, Droplets, Zap, Hammer, Sun, Music, Tent,
  Scissors, Cog, Sprout, Shield, Paintbrush, Stethoscope,
  Camera, Wind, Laptop, Utensils, Car, Flame
} from 'lucide-react';

export const SERVICE_ICON_MAP = {
  Sprout,
  Droplets,
  Sun,
  Truck,
  Wrench,
  Hammer,
  Paintbrush,
  Zap,
  Tent,
  Music,
  Scissors,
  Stethoscope,
  Camera,
  Wind,
  Laptop,
  Utensils,
  Car,
  Flame,
  Cog,
  Shield
};

const KEYWORD_RULES = [
  { keywords: ['harvester', 'thresher', 'crop', 'seed', 'kheti', 'agri', 'farm', 'spray', 'fertilizer', 'nursery'], icon: 'Sprout', color: 'emerald' },
  { keywords: ['borewell', 'water', 'tanker', 'pump', 'tubewell', 'submersible', 'handpump', 'ro', 'filter'], icon: 'Droplets', color: 'sky' },
  { keywords: ['solar', 'panel', 'sun', 'inverter', 'battery'], icon: 'Sun', color: 'amber' },
  { keywords: ['dj', 'sound', 'band', 'music', 'speaker', 'orchestra'], icon: 'Music', color: 'violet' },
  { keywords: ['tent', 'shadi', 'wedding', 'event', 'decor', 'pandal', 'stage'], icon: 'Tent', color: 'rose' },
  { keywords: ['halwai', 'cater', 'food', 'cook', 'rasoi', 'tiffin', 'dairy', 'milk'], icon: 'Utensils', color: 'orange' },
  { keywords: ['paint', 'putty', 'whitewash', 'colour', 'color'], icon: 'Paintbrush', color: 'orange' },
  { keywords: ['carpenter', 'wood', 'furniture', 'mistri', 'mason', 'rajmistri', 'construction', 'tiles', 'marble'], icon: 'Hammer', color: 'amber' },
  { keywords: ['barber', 'salon', 'hair', 'tailor', 'silai', 'boutique', 'parlour', 'beauty'], icon: 'Scissors', color: 'violet' },
  { keywords: ['doctor', 'vet', 'pashu', 'clinic', 'medical', 'health', 'nurse', 'ambulance', 'dawai'], icon: 'Stethoscope', color: 'rose' },
  { keywords: ['photo', 'video', 'camera', 'drone', 'studio', 'shoot'], icon: 'Camera', color: 'sky' },
  { keywords: ['ac', 'fridge', 'cooler', 'fan', 'freeze', 'air'], icon: 'Wind', color: 'sky' },
  { keywords: ['csc', 'jan seva', 'computer', 'online', 'cyber', 'print', 'xerox', 'form', 'aadhaar'], icon: 'Laptop', color: 'indigo' },
  { keywords: ['car', 'taxi', 'cab', 'bolero', 'scorpio', 'auto', 'rickshaw', 'driver'], icon: 'Car', color: 'indigo' },
  { keywords: ['transport', 'tempo', 'pickup', 'loader', 'trolley', 'truck', 'goods', 'shifting'], icon: 'Truck', color: 'amber' },
  { keywords: ['gas', 'welding', 'iron', 'lohar', 'fabrication', 'gate', 'grill'], icon: 'Flame', color: 'orange' },
  { keywords: ['electric', 'wiring', 'light', 'generator', 'motor'], icon: 'Zap', color: 'indigo' },
  { keywords: ['mechanic', 'bike', 'puncture', 'repair', 'service', 'garage'], icon: 'Wrench', color: 'indigo' },
  { keywords: ['machine', 'mill', 'chakki', 'atta', 'rice', 'oil', 'expeller'], icon: 'Cog', color: 'emerald' },
  { keywords: ['guard', 'security', 'insurance', 'bima', 'cctv'], icon: 'Shield', color: 'emerald' }
];

export const detectServiceIconAndColor = (name = '') => {
  const lower = String(name).toLowerCase().trim();
  if (!lower) return null;
  for (const rule of KEYWORD_RULES) {
    if (rule.keywords.some((kw) => lower.includes(kw))) {
      return { icon: rule.icon, color: rule.color };
    }
  }
  return null;
};
