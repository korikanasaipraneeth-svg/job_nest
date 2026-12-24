export const COMPANY_LOGOS = {
  infosys: { name: 'Infosys', logo: '/logos/infosys.png', height: 24 },
  tcs: { name: 'TCS', logo: '/logos/tcs.png', height: 26 },
  wipro: { name: 'Wipro', logo: '/logos/wipro.png', height: 32 },
  accenture: { name: 'Accenture', logo: '/logos/accenture.png', height: 22 },
  cognizant: { name: 'Cognizant', logo: '/logos/cognizant.png', height: 20 },
  flipkart: { name: 'Flipkart', logo: '/logos/flipkart.png', height: 24 },
  amazon: { name: 'Amazon', logo: '/logos/amazon.png', height: 24 },
  myntra: { name: 'Myntra', logo: '/logos/myntra.png', height: 24 },
  swiggy: { name: 'Swiggy', logo: '/logos/swiggy.png', height: 24 },
  uber: { name: 'Uber', logo: '/logos/uber.png', height: 20 },
  zoho: { name: 'Zoho', logo: '/logos/zoho.png', height: 28 },
  phonepe: { name: 'PhonePe', logo: '/logos/phonepe.png', height: 24 },
  bigbasket: { name: 'BigBasket', logo: '/logos/bigbasket.png', height: 22, rounded: true },
};

export const ECOSYSTEM_PARTNERS = Object.values(COMPANY_LOGOS);

export function getCompanyLogo(nameOrId = '') {
  const lower = String(nameOrId || '').toLowerCase();
  if (!lower) return null;
  const key = Object.keys(COMPANY_LOGOS).find((k) => lower.includes(k));
  return key ? COMPANY_LOGOS[key] : null;
}
