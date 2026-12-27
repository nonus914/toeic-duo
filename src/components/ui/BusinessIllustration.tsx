import React from 'react';
import type { EtsThemeId } from '../../types/toeic';

export const BUSINESS_ILLUSTRATION_NAMES = [
  // Bureau / RH
  'laptop',
  'contract',
  'meeting',
  'calendar',
  'badge',
  'resume',
  'briefcase',
  'presentation',
  // Voyage / Logistique
  'airplane',
  'suitcase',
  'train',
  'hotel',
  'delivery-box',
  'warehouse',
  'map-pin',
  'passport',
  // Finance / Achats
  'invoice',
  'credit-card',
  'chart-up',
  'calculator',
  'receipt',
  'piggy-bank',
  'shopping-bag',
  'discount-tag',
  // Quotidien / Tech / Restau
  'coffee-cup',
  'restaurant-menu',
  'wrench',
  'server',
  'headphones-desk',
  'megaphone',
  'building',
  'safety-helmet',
] as const;

export type BusinessIllustrationName = (typeof BUSINESS_ILLUSTRATION_NAMES)[number];

export const UNIT_ILLUSTRATION_MAP: Record<EtsThemeId, BusinessIllustrationName> = {
  foundations: 'calendar',
  'general-business': 'briefcase',
  offices: 'laptop',
  personnel: 'resume',
  purchasing: 'delivery-box',
  travel: 'airplane',
  'dining-out': 'restaurant-menu',
  'finance-budgeting': 'chart-up',
  'corporate-dev': 'presentation',
  manufacturing: 'safety-helmet',
  'technical-areas': 'server',
  'housing-property': 'building',
  health: 'headphones-desk',
  entertainment: 'megaphone',
};

const KEYWORD_MATCHERS: Array<[RegExp, BusinessIllustrationName]> = [
  [/\b(laptop|computer|keyboard|desktop|software|screen)\b/, 'laptop'],
  [/\b(contract|agreement|sign|signature|clause|renew)\b/, 'contract'],
  [/\b(meeting|conference|workshop|seminar|agenda|colleague|discuss)\b/, 'meeting'],
  [/\b(calendar|schedule|deadline|appointment|date|postpone|reschedule)\b/, 'calendar'],
  [/\b(badge|pass|credential|id card|security)\b/, 'badge'],
  [/\b(resume|cv|applicant|candidate|hire|recruit|interview)\b/, 'resume'],
  [/\b(briefcase|business|office|executive|manager)\b/, 'briefcase'],
  [/\b(presentation|slide|report|briefing|pitch|quarterly)\b/, 'presentation'],
  [/\b(flight|airplane|airport|airline|boarding|depart|departure|ticket)\b/, 'airplane'],
  [/\b(suitcase|luggage|baggage|pack)\b/, 'suitcase'],
  [/\b(train|station|railway|commute|transit)\b/, 'train'],
  [/\b(hotel|room|reservation|check-in|guest|lobby|accommodation)\b/, 'hotel'],
  [/\b(delivery|shipment|package|parcel|box|cargo|courier|deliver)\b/, 'delivery-box'],
  [/\b(warehouse|inventory|stock|storage|supply)\b/, 'warehouse'],
  [/\b(map|location|address|venue|branch|direction|route)\b/, 'map-pin'],
  [/\b(passport|visa|customs|border|international)\b/, 'passport'],
  [/\b(invoice|bill|billing|payable|due)\b/, 'invoice'],
  [/\b(credit|card|payment|pay|charge|transaction)\b/, 'credit-card'],
  [/\b(chart|growth|profit|revenue|sales|increase|market|trend)\b/, 'chart-up'],
  [/\b(budget|calculate|estimate|accounting|audit|figure|tax)\b/, 'calculator'],
  [/\b(receipt|refund|reimburse|reimbursement|expense)\b/, 'receipt'],
  [/\b(save|saving|savings|bank|fund|deposit|salary)\b/, 'piggy-bank'],
  [/\b(shop|shopping|purchase|order|buy|bag|retail|customer)\b/, 'shopping-bag'],
  [/\b(discount|sale|coupon|voucher|offer|promotion|price)\b/, 'discount-tag'],
  [/\b(coffee|cafe|tea|break|beverage|drink)\b/, 'coffee-cup'],
  [/\b(restaurant|menu|dining|lunch|dinner|catering|meal|food)\b/, 'restaurant-menu'],
  [/\b(repair|maintenance|fix|tool|wrench|broken|technician)\b/, 'wrench'],
  [/\b(server|network|database|cloud|system|outage|backup|it)\b/, 'server'],
  [/\b(support|headset|headphones|call|service|desk|hotline)\b/, 'headphones-desk'],
  [/\b(announce|announcement|marketing|launch|event|campaign|press)\b/, 'megaphone'],
  [/\b(building|property|rent|lease|headquarters|facility|lobby)\b/, 'building'],
  [/\b(safety|helmet|construction|factory|plant|inspection|manufacture)\b/, 'safety-helmet'],
];

export function matchVocabIllustration(word: string): BusinessIllustrationName | null {
  const low = word.trim().toLowerCase();
  if (!low) return null;
  for (const [regex, name] of KEYWORD_MATCHERS) {
    if (regex.test(low)) return name;
  }
  return null;
}

export interface BusinessIllustrationProps {
  name: BusinessIllustrationName;
  size?: number;
  className?: string;
  alt?: string;
}

export const BusinessIllustration: React.FC<BusinessIllustrationProps> = ({
  name,
  size = 64,
  className = '',
  alt = '',
}) => (
  <img
    src={`/assets/illustrations/${name}.svg`}
    alt={alt}
    width={size}
    height={size}
    style={{ width: size, height: size }}
    className={`shrink-0 object-contain select-none ${className}`}
    draggable={false}
    loading="lazy"
  />
);
