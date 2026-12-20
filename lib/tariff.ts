export interface CorridorTariff {
  countryCode: 'EG' | 'SA' | 'AE';
  labelAr: string;
  labelEn: string;
  currency: 'EGP' | 'SAR' | 'AED';
  cbmSeaRateUSD: number;
  minLclUSD: number;
  customsEstPct: number;
  exchangeRate: number;
}

export const DEFAULT_TARIFFS: Record<'EG' | 'SA' | 'AE', CorridorTariff> = {
  EG: {
    countryCode: 'EG',
    labelAr: 'الصين ➔ مصر (السخنة / الإسكندرية)',
    labelEn: 'China ➔ Egypt (Sokhna / Alexandria)',
    currency: 'EGP',
    cbmSeaRateUSD: 145,
    minLclUSD: 95,
    customsEstPct: 8,
    exchangeRate: 50.25,
  },
  SA: {
    countryCode: 'SA',
    labelAr: 'الصين ➔ السعودية (جدة / الدمام)',
    labelEn: 'China ➔ Saudi Arabia (Jeddah / Dammam)',
    currency: 'SAR',
    cbmSeaRateUSD: 130,
    minLclUSD: 85,
    customsEstPct: 5,
    exchangeRate: 3.75,
  },
  AE: {
    countryCode: 'AE',
    labelAr: 'الصين ➔ الإمارات (جبل علي / خليفة)',
    labelEn: 'China ➔ UAE (Jebel Ali / Khalifa)',
    currency: 'AED',
    cbmSeaRateUSD: 115,
    minLclUSD: 75,
    customsEstPct: 5,
    exchangeRate: 3.67,
  },
};

export function resolveTariffsFromSettings(
  settings: Record<string, string>
): Record<'EG' | 'SA' | 'AE', CorridorTariff> {
  const num = (key: string, fallback: number) => {
    const v = parseFloat(settings[key]);
    return Number.isFinite(v) && v > 0 ? v : fallback;
  };

  return {
    EG: {
      ...DEFAULT_TARIFFS.EG,
      cbmSeaRateUSD: num('tariff_cbm_eg', DEFAULT_TARIFFS.EG.cbmSeaRateUSD),
      minLclUSD: num('tariff_min_lcl_eg', DEFAULT_TARIFFS.EG.minLclUSD),
      customsEstPct: num('tariff_customs_pct_eg', DEFAULT_TARIFFS.EG.customsEstPct),
      exchangeRate: num('rate_usd_to_egp', DEFAULT_TARIFFS.EG.exchangeRate),
    },
    SA: {
      ...DEFAULT_TARIFFS.SA,
      cbmSeaRateUSD: num('tariff_cbm_sa', DEFAULT_TARIFFS.SA.cbmSeaRateUSD),
      minLclUSD: num('tariff_min_lcl_sa', DEFAULT_TARIFFS.SA.minLclUSD),
      customsEstPct: num('tariff_customs_pct_sa', DEFAULT_TARIFFS.SA.customsEstPct),
      exchangeRate: num('rate_usd_to_sar', DEFAULT_TARIFFS.SA.exchangeRate),
    },
    AE: {
      ...DEFAULT_TARIFFS.AE,
      cbmSeaRateUSD: num('tariff_cbm_ae', DEFAULT_TARIFFS.AE.cbmSeaRateUSD),
      minLclUSD: num('tariff_min_lcl_ae', DEFAULT_TARIFFS.AE.minLclUSD),
      customsEstPct: num('tariff_customs_pct_ae', DEFAULT_TARIFFS.AE.customsEstPct),
      exchangeRate: num('rate_usd_to_aed', DEFAULT_TARIFFS.AE.exchangeRate),
    },
  };
}
