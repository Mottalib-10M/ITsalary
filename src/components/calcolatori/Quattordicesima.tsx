import { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import CampoInput from '../ui/CampoInput';
import BarraScomposizione from '../ui/BarraScomposizione';
import { calcolaIRPEF, aliquotaMarginale, calcolaContributiINPS } from '../../lib/irpef-engine';
import { formatCurrency, formatRate } from '../../lib/format-it';
import { formatters } from '../../lib/format';
import { formatCurrency as formatCurrencyLocale, formatPercent as formatPercentLocale } from '../../lib/format';
import type { Lang } from '../../i18n/types';
import { t } from '../../i18n/index';

const CCNL_CON_QUATTORDICESIMA = [
  { nome: 'Commercio (Terziario)', descrizione: 'Confcommercio, CCNL Commercio e Terziario' },
  { nome: 'Turismo', descrizione: 'Alberghi, pubblici esercizi, agenzie viaggio' },
  { nome: 'Banche e Credito', descrizione: 'ABI, credito cooperativo' },
  { nome: 'Assicurazioni', descrizione: 'ANIA' },
  { nome: 'Alimentari (Industria)', descrizione: 'Industria alimentare' },
  { nome: 'Autotrasporto e Logistica', descrizione: 'Trasporti e spedizioni' },
  { nome: 'Studi professionali', descrizione: 'Confprofessioni' },
  { nome: 'Chimico-farmaceutico', descrizione: 'Industria chimica e farmaceutica' },
];

const CCNL_EN: Record<string, [string, string]> = {
  'Commercio (Terziario)': ['Retail and services', 'Confcommercio, CCNL Commercio e Terziario'],
  Turismo: ['Tourism', 'Hotels, bars and restaurants, travel agencies'],
  'Banche e Credito': ['Banking and credit', 'ABI, cooperative banks'],
  Assicurazioni: ['Insurance', 'ANIA'],
  'Alimentari (Industria)': ['Food manufacturing', 'Food industry'],
  'Autotrasporto e Logistica': ['Road haulage and logistics', 'Transport and shipping'],
  'Studi professionali': ['Professional practices', 'Confprofessioni'],
  'Chimico-farmaceutico': ['Chemicals and pharmaceuticals', 'Chemical and pharmaceutical industry'],
};

export default function Quattordicesima({ lang = 'it' }: { lang?: Lang }) {
  const tr = (it: string, en: string) => (lang === 'en' ? en : it);
  const { formatCurrency, formatRate } = formatters(lang);
  const [ral, setRal] = useState(30_000);
  const [mesiLavorati, setMesiLavorati] = useState(12);
  const isInitialMount = useRef(true);

  // URL state
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const r = params.get('ral');
    if (r) setRal(parseInt(r, 10) || 30_000);
    const m = params.get('mesi');
    if (m) setMesiLavorati(Math.min(12, Math.max(1, parseInt(m, 10) || 12)));
    if (window.location.search) History.prototype.replaceState.call(window.history, {}, '', window.location.pathname);
    setTimeout(() => { isInitialMount.current = false; }, 0);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (isInitialMount.current) return;
    const url = new URL(window.location.href);
    url.searchParams.set('ral', String(ral));
    if (mesiLavorati !== 12) url.searchParams.set('mesi', String(mesiLavorati));
    else url.searchParams.delete('mesi');
    History.prototype.replaceState.call(window.history, {}, '', url.toString());
  }, [ral, mesiLavorati]);

  const risultato = useMemo(() => {
    if (ral <= 0) return null;

    // Quattordicesima lorda = RAL/12, prorated
    const quattordicesimaPiena = ral / 12;
    const quattordicesimaLorda = quattordicesimaPiena * (mesiLavorati / 12);

    // INPS on quattordicesima (9.19%)
    const inpsQuattordicesima = Math.round(quattordicesimaLorda * 0.0919 * 100) / 100;

    // Imponibile fiscale annuo per scaglione marginale
    const inpsAnnuo = calcolaContributiINPS(ral);
    const imponibileAnnuo = ral - inpsAnnuo;

    // Imponibile della quattordicesima
    const imponibileQuattordicesima = quattordicesimaLorda - inpsQuattordicesima;

    // Tassata all'aliquota marginale SENZA detrazioni
    const aliquotaMarg = aliquotaMarginale(imponibileAnnuo);
    const irpefQuattordicesima = Math.round(imponibileQuattordicesima * aliquotaMarg * 100) / 100;

    // Netto
    const nettoQuattordicesima = Math.round((quattordicesimaLorda - inpsQuattordicesima - irpefQuattordicesima) * 100) / 100;

    return {
      quattordicesimaLorda: Math.round(quattordicesimaLorda * 100) / 100,
      inpsQuattordicesima,
      imponibileQuattordicesima: Math.round(imponibileQuattordicesima * 100) / 100,
      aliquotaMarginale: aliquotaMarg,
      irpefQuattordicesima,
      nettoQuattordicesima,
    };
  }, [ral, mesiLavorati]);

  return (
    <div className="space-y-8">
      {/* Input Section */}
      <div className="rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-6 sm:p-8">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-6">
          {tr("Inserisci i tuoi dati", "Your details")}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <CampoInput
            label={tr("RAL (Retribuzione Annua Lorda)", "RAL (gross annual salary)")}
            value={ral}
            onChange={setRal}
            min={0}
            max={300_000}
            suffix="€"
            helpText={tr("Il tuo stipendio lordo annuale", "Your gross salary for the year")}
            lang={lang}
          />
          <CampoInput
            label={tr("Mesi lavorati nell'anno", "Months worked this year")}
            value={mesiLavorati}
            onChange={useCallback((v: number) => setMesiLavorati(Math.min(12, Math.max(1, Math.round(v)))), [])}
            min={1}
            max={12}
            helpText={tr("Per la quattordicesima pro-rata (1-12)", "For a pro-rata 14th-month payment (1-12)")}
            lang={lang}
          />
        </div>
      </div>

      {/* Results Section */}
      {risultato && (
        <>
          {/* Hero Result */}
          <div className="rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 shadow-lg shadow-gray-200/50 dark:shadow-black/20 p-6 sm:p-8">
            <p className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
              {tr("Quattordicesima netta", "Net 14th-month pay")}
            </p>
            <p className="text-4xl sm:text-5xl font-bold text-brand tracking-tight leading-tight">
              {formatCurrency(risultato.nettoQuattordicesima)}
            </p>
            <p className="mt-2 text-base text-gray-600 dark:text-gray-400">
              {tr("Quattordicesima lorda", "Gross 14th-month pay")}: {formatCurrency(risultato.quattordicesimaLorda)}
              {mesiLavorati < 12 && (
                <span className="ml-2 text-sm text-gray-500 dark:text-gray-500">
                  {lang === 'en' ? <>(pro rata, {mesiLavorati} of 12 months)</> : <>(pro-rata {mesiLavorati}/12 mesi)</>}
                </span>
              )}
            </p>
            <div className="mt-4">
              <span className="inline-flex items-center rounded-full bg-brand/10 dark:bg-brand/20 px-3 py-1 text-sm font-semibold text-brand">
                {tr("Aliquota marginale", "Marginal rate")}: {formatRate(risultato.aliquotaMarginale)}
              </span>
            </div>
          </div>

          {/* Breakdown */}
          <div className="rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-6 sm:p-8">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-6">
              {tr("Dettaglio calcolo", "How it's worked out")}
            </h3>
            <div className="space-y-4">
              <div className="flex justify-between items-center py-3 border-b border-gray-100 dark:border-gray-800">
                <span className="text-gray-600 dark:text-gray-400">{tr("Quattordicesima lorda", "Gross 14th-month pay")}</span>
                <span className="font-semibold text-gray-900 dark:text-white">{formatCurrency(risultato.quattordicesimaLorda)}</span>
              </div>
              <div className="flex justify-between items-center py-3 border-b border-gray-100 dark:border-gray-800">
                <span className="text-gray-600 dark:text-gray-400">{tr("Contributi INPS (9,19%)", "INPS contributions (9.19%)")}</span>
                <span className="font-semibold text-red-600 dark:text-red-400">- {formatCurrency(risultato.inpsQuattordicesima)}</span>
              </div>
              <div className="flex justify-between items-center py-3 border-b border-gray-100 dark:border-gray-800">
                <span className="text-gray-600 dark:text-gray-400">{tr("Imponibile quattordicesima", "Taxable amount")}</span>
                <span className="font-semibold text-gray-900 dark:text-white">{formatCurrency(risultato.imponibileQuattordicesima)}</span>
              </div>
              <div className="flex justify-between items-center py-3 border-b border-gray-100 dark:border-gray-800">
                <span className="text-gray-600 dark:text-gray-400">IRPEF ({formatRate(risultato.aliquotaMarginale)})</span>
                <span className="font-semibold text-red-600 dark:text-red-400">- {formatCurrency(risultato.irpefQuattordicesima)}</span>
              </div>
              <div className="flex justify-between items-center py-3 bg-green-50 dark:bg-green-900/20 -mx-6 px-6 rounded-lg">
                <span className="font-semibold text-gray-900 dark:text-white">{tr("Quattordicesima netta", "Net 14th-month pay")}</span>
                <span className="text-xl font-bold text-brand">{formatCurrency(risultato.nettoQuattordicesima)}</span>
              </div>
            </div>
          </div>

          {/* Visual Breakdown */}
          <div className="rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-6 sm:p-8">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-6">
              {tr("Composizione della quattordicesima", "Where your 14th-month pay goes")}
            </h3>
            <BarraScomposizione
              lang={lang}
              total={risultato.quattordicesimaLorda}
              items={[
                { label: tr("Netto", "Net"), value: risultato.nettoQuattordicesima, color: '#22c55e' },
                { label: 'INPS', value: risultato.inpsQuattordicesima, color: '#3b82f6' },
                { label: 'IRPEF', value: risultato.irpefQuattordicesima, color: '#E63946' },
              ]}
            />
          </div>
        </>
      )}

      {/* CCNL Table */}
      <div className="rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-6 sm:p-8">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
          {tr("Quali CCNL prevedono la quattordicesima?", "Which national contracts (CCNL) include a 14th-month payment?")}
        </h3>
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-6">
          {tr("La quattordicesima non è prevista per legge ma è stabilita da alcuni contratti collettivi nazionali di lavoro (CCNL). Verifica il tuo contratto per sapere se ne hai diritto.", "The law does not require a 14th-month payment; some national collective agreements (CCNL) do. Check your contract to see whether you are entitled to it.")}
        </p>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 dark:border-gray-700">
                <th className="text-left py-3 px-4 font-semibold text-gray-900 dark:text-white">CCNL</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-900 dark:text-white">{tr("Settore", "Sector")}</th>
              </tr>
            </thead>
            <tbody>
              {CCNL_CON_QUATTORDICESIMA.map((ccnl) => (
                <tr key={lang === 'en' ? CCNL_EN[ccnl.nome]?.[0] ?? ccnl.nome : ccnl.nome} className="border-b border-gray-100 dark:border-gray-800">
                  <td className="py-3 px-4 font-medium text-gray-900 dark:text-white">{lang === 'en' ? CCNL_EN[ccnl.nome]?.[0] ?? ccnl.nome : ccnl.nome}</td>
                  <td className="py-3 px-4 text-gray-600 dark:text-gray-400">{lang === 'en' ? CCNL_EN[ccnl.nome]?.[1] ?? ccnl.descrizione : ccnl.descrizione}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Info Box */}
      <div className="rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-900/20 p-5">
        <div className="flex gap-3">
          <svg className="h-5 w-5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0Zm-7-4a1 1 0 1 1-2 0 1 1 0 0 1 2 0ZM9 9a.75.75 0 0 0 0 1.5h.253a.25.25 0 0 1 .244.304l-.459 2.066A1.75 1.75 0 0 0 10.747 15H11a.75.75 0 0 0 0-1.5h-.253a.25.25 0 0 1-.244-.304l.459-2.066A1.75 1.75 0 0 0 9.253 9H9Z" clipRule="evenodd" />
          </svg>
          <div>
            <p className="text-sm font-semibold text-blue-800 dark:text-blue-300">
              {tr("Quando viene pagata la quattordicesima?", "When is the 14th-month payment made?")}
            </p>
            <p className="mt-1 text-sm text-blue-700 dark:text-blue-400">
              {tr("La quattordicesima viene generalmente erogata a giugno o luglio, in corrispondenza delle ferie estive. Come la tredicesima, viene tassata all'aliquota marginale IRPEF senza le detrazioni da lavoro dipendente.", "It is usually paid in June or July, ahead of the summer holidays. Like the 13th-month payment, it is taxed at your marginal IRPEF rate with no employee tax credits.")}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
