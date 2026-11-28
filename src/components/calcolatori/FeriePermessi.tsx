import { useState, useMemo, useEffect, useRef } from 'react';
import type { Lang } from '../../i18n/types';
import { t } from '../../i18n/index';
import CampoInput from '../ui/CampoInput';
import SelettoreMensilita from '../ui/SelettoreMensilita';
import BarraScomposizione from '../ui/BarraScomposizione';
import { calcolaFeriePermessi } from '../../lib/irpef-engine';
import { formatCurrency, formatNumber, formatPercent } from '../../lib/format-it';
import { formatters } from '../../lib/format';
import { formatCurrency as formatCurrencyLocale, formatPercent as formatPercentLocale } from '../../lib/format';

export default function FeriePermessi({ lang = 'it' }: { lang?: Lang }) {
  const tr = (it: string, en: string) => (lang === 'en' ? en : it);
  const { formatCurrency, formatNumber, formatPercent } = formatters(lang);
  const [ral, setRal] = useState(30_000);
  const [giorniFerie, setGiorniFerie] = useState(10);
  const [orePermessi, setOrePermessi] = useState(16);
  const [oreSettimanali, setOreSettimanali] = useState(40);
  const [mensilita, setMensilita] = useState<12 | 13 | 14>(13);
  const isInitialMount = useRef(true);

  // URL state
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const r = params.get('ral');
    if (r) setRal(parseInt(r, 10) || 30_000);
    const gf = params.get('ferie');
    if (gf) setGiorniFerie(parseInt(gf, 10) || 10);
    const op = params.get('permessi');
    if (op) setOrePermessi(parseInt(op, 10) || 16);
    const os = params.get('ore');
    if (os) setOreSettimanali(parseInt(os, 10) || 40);
    const m = params.get('mensilita');
    if (m && [12, 13, 14].includes(Number(m))) setMensilita(Number(m) as 12 | 13 | 14);
    if (window.location.search) History.prototype.replaceState.call(window.history, {}, '', window.location.pathname);
    setTimeout(() => { isInitialMount.current = false; }, 0);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (isInitialMount.current) return;
    const url = new URL(window.location.href);
    url.searchParams.set('ral', String(ral));
    if (giorniFerie !== 10) url.searchParams.set('ferie', String(giorniFerie));
    else url.searchParams.delete('ferie');
    if (orePermessi !== 16) url.searchParams.set('permessi', String(orePermessi));
    else url.searchParams.delete('permessi');
    if (oreSettimanali !== 40) url.searchParams.set('ore', String(oreSettimanali));
    else url.searchParams.delete('ore');
    if (mensilita !== 13) url.searchParams.set('mensilita', String(mensilita));
    else url.searchParams.delete('mensilita');
    History.prototype.replaceState.call(window.history, {}, '', url.toString());
  }, [ral, giorniFerie, orePermessi, oreSettimanali, mensilita]);

  const risultato = useMemo(() => {
    if (ral <= 0) return null;

    return calcolaFeriePermessi({
      ral,
      giorniFerieNonGodute: giorniFerie,
      orePermessiNonGoduti: orePermessi,
      mensilita,
      oreSettimanali,
    });
  }, [ral, giorniFerie, orePermessi, mensilita, oreSettimanali]);

  return (
    <div className="space-y-8">
      {/* Input Section */}
      <div className="rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-6 sm:p-8">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-6">
          {tr("Inserisci i tuoi dati", "Your details")}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          <CampoInput
            lang={lang}
            label={tr("RAL (Retribuzione Annua Lorda)", "RAL (gross annual salary)")}
            value={ral}
            onChange={setRal}
            min={0}
            max={300_000}
            suffix="€"
            helpText={tr("Il tuo stipendio lordo annuale", "Your gross salary for the year")}
          />
          <CampoInput
            lang={lang}
            label={tr("Giorni ferie non godute", "Unused holiday days")}
            value={giorniFerie}
            onChange={(v) => setGiorniFerie(Math.max(0, Math.round(v)))}
            min={0}
            max={60}
            helpText={tr("Giorni lavorativi di ferie residue", "Working days of holiday still owed to you")}
          />
          <CampoInput
            lang={lang}
            label={tr("Ore permessi non goduti", "Unused leave hours")}
            value={orePermessi}
            onChange={(v) => setOrePermessi(Math.max(0, Math.round(v)))}
            min={0}
            max={200}
            suffix="h"
            helpText={tr("Ore di ROL/ex festività residue", "Remaining ROL / ex-festività hours")}
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mt-6">
          <CampoInput
            lang={lang}
            label={tr("Ore settimanali", "Hours per week")}
            value={oreSettimanali}
            onChange={(v) => setOreSettimanali(Math.max(1, Math.round(v)))}
            min={1}
            max={48}
            helpText={tr("Default: 40 ore (full-time)", "Default: 40 hours (full time)")}
          />
          <SelettoreMensilita lang={lang} value={mensilita} onChange={setMensilita} />
        </div>
      </div>

      {/* Results */}
      {risultato && (
        <>
          {/* Hero Result */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 shadow-lg shadow-gray-200/50 dark:shadow-black/20 p-6 sm:p-8">
              <p className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
                {tr("Importo lordo totale", "Total gross amount")}
              </p>
              <p className="text-3xl sm:text-4xl font-bold text-brand tracking-tight leading-tight">
                {formatCurrency(risultato.lordoTotale)}
              </p>
              <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
                {tr('Ferie', 'Holiday')}: {formatCurrency(risultato.lordoFerie)} + {tr('Permessi', 'Leave')}: {formatCurrency(risultato.lordoPermessi)}
              </p>
            </div>
            <div className="rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 shadow-lg shadow-gray-200/50 dark:shadow-black/20 p-6 sm:p-8">
              <p className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
                {tr("Netto stimato in busta", "Estimated take-home")}
              </p>
              <p className="text-3xl sm:text-4xl font-bold text-green-600 dark:text-green-400 tracking-tight leading-tight">
                {formatCurrency(risultato.nettoStimato)}
              </p>
              <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
                {tr("Al netto di INPS e IRPEF (stima)", "After INPS and IRPEF (estimate)")}
              </p>
            </div>
          </div>

          {/* Rate Reference */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-5">
              <p className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">{tr("Retribuzione giornaliera", "Daily pay")}</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{formatCurrency(risultato.retribuzioneGiornaliera)}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">RAL / {mensilita} / 26</p>
            </div>
            <div className="rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-5">
              <p className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">{tr("Retribuzione oraria", "Hourly pay")}</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{formatCurrency(risultato.retribuzioneOraria)}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{tr('Giornaliera', 'Daily')} / {formatNumber(oreSettimanali / 5)} {tr('ore', 'hours')}</p>
            </div>
            <div className="rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-5">
              <p className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">{tr("Lordo ferie", "Holiday pay (gross)")}</p>
              <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">{formatCurrency(risultato.lordoFerie)}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{giorniFerie} {tr('giorni', 'days')}</p>
            </div>
            <div className="rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-5">
              <p className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">{tr("Lordo permessi", "Leave pay (gross)")}</p>
              <p className="text-2xl font-bold text-purple-600 dark:text-purple-400">{formatCurrency(risultato.lordoPermessi)}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{orePermessi} {tr('ore', 'hours')}</p>
            </div>
          </div>

          {/* Breakdown Bar */}
          {risultato.lordoTotale > 0 && (
            <div className="rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-6 sm:p-8">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-6">
                {tr("Composizione dell'importo lordo", "What the gross amount is made of")}
              </h3>
              <BarraScomposizione
                lang={lang}
                total={risultato.lordoTotale}
                items={[
                  { label: tr("Netto stimato", "Estimated net"), value: risultato.nettoStimato, color: '#22c55e' },
                  { label: tr('INPS (9,19%)', 'INPS (9.19%)'), value: risultato.inpsDipendente, color: '#E63946' },
                  { label: tr("IRPEF stimata", "Estimated IRPEF"), value: risultato.irpefStimata, color: '#f59e0b' },
                ]}
              />
            </div>
          )}

          {/* Detail Table */}
          <div className="rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-6 sm:p-8">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-6">
              {tr("Calcolo dettagliato", "Step by step")}
            </h3>
            <div className="space-y-1">
              <div className="flex justify-between items-center py-3 border-b border-gray-100 dark:border-gray-800">
                <div>
                  <span className="text-gray-900 dark:text-white font-medium">{tr("indennità ferie non godute", "Pay for unused holiday")}</span>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {formatCurrency(risultato.retribuzioneGiornaliera)} x {giorniFerie} {tr('giorni', 'days')}
                  </p>
                </div>
                <span className="font-semibold text-gray-900 dark:text-white">{formatCurrency(risultato.lordoFerie)}</span>
              </div>
              <div className="flex justify-between items-center py-3 border-b border-gray-100 dark:border-gray-800">
                <div>
                  <span className="text-gray-900 dark:text-white font-medium">{tr("indennità permessi non goduti", "Pay for unused leave")}</span>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {formatCurrency(risultato.retribuzioneOraria)} x {orePermessi} {tr('ore', 'hours')}
                  </p>
                </div>
                <span className="font-semibold text-gray-900 dark:text-white">{formatCurrency(risultato.lordoPermessi)}</span>
              </div>
              <div className="flex justify-between items-center py-3 border-b border-gray-200 dark:border-gray-700 font-medium">
                <span className="text-gray-900 dark:text-white">{tr("Totale lordo", "Total gross")}</span>
                <span className="text-lg font-bold text-gray-900 dark:text-white">{formatCurrency(risultato.lordoTotale)}</span>
              </div>

              <div className="flex justify-between items-center py-3 border-b border-gray-100 dark:border-gray-800">
                <div>
                  <span className="text-gray-600 dark:text-gray-400">{tr("Contributi INPS dipendente (9,19%)", "Employee INPS contributions (9.19%)")}</span>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {formatCurrency(risultato.lordoTotale)} x {tr('9,19%', '9.19%')}
                  </p>
                </div>
                <span className="font-semibold text-red-600 dark:text-red-400">- {formatCurrency(risultato.inpsDipendente)}</span>
              </div>
              <div className="flex justify-between items-center py-3 border-b border-gray-100 dark:border-gray-800">
                <div>
                  <span className="text-gray-600 dark:text-gray-400">{tr("IRPEF stimata (aliquota marginale)", "Estimated IRPEF (marginal rate)")}</span>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {tr("Tassazione ordinaria sull'imponibile", "Taxed as ordinary income")}
                  </p>
                </div>
                <span className="font-semibold text-red-600 dark:text-red-400">- {formatCurrency(risultato.irpefStimata)}</span>
              </div>

              <div className="flex justify-between items-center py-4 bg-green-50 dark:bg-green-900/20 -mx-6 px-6 rounded-lg mt-2">
                <span className="font-bold text-gray-900 dark:text-white">{tr("Netto stimato in busta", "Estimated take-home")}</span>
                <span className="text-xl font-bold text-green-600 dark:text-green-400">{formatCurrency(risultato.nettoStimato)}</span>
              </div>
            </div>
          </div>

          {/* Info Box */}
          <div className="rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-900/20 p-5">
            <div className="flex gap-3">
              <svg className="h-5 w-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M8.485 2.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.189-1.458-1.515-2.625L8.485 2.495ZM10 5a.75.75 0 0 1 .75.75v3.5a.75.75 0 0 1-1.5 0v-3.5A.75.75 0 0 1 10 5Zm0 9a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z" clipRule="evenodd" />
              </svg>
              <div>
                <p className="text-sm font-semibold text-amber-800 dark:text-amber-300">
                  {tr("Nota importante sulla tassazione", "How this payment is taxed")}
                </p>
                <p className="mt-1 text-sm text-amber-700 dark:text-amber-400">
                  {lang === 'en' ? (
                    <>Pay for unused holiday and leave is taxed as <strong>ordinary income</strong> (not separately), under art. 51 of the TUIR. It is added to that month's income and IRPEF is charged at your marginal rate. The final net amount can change with the year-end tax adjustment.</>
                  ) : (
                    <>L'indennità per ferie e permessi non goduti è soggetta a <strong>tassazione ordinaria</strong> (non
                  separata), come stabilito dall'art. 51 del TUIR. Viene quindi cumulata con il reddito del mese in
                  cui viene erogata, e l'IRPEF viene calcolata sulla base dell'aliquota marginale del lavoratore.
                  L'importo netto effettivo può variare in base al conguaglio fiscale di fine anno.</>
                  )}
                </p>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
