import { useState, useMemo, useEffect, useRef } from 'react';
import type { Lang } from '../../i18n/types';
import { t } from '../../i18n/index';
import CampoInput from '../ui/CampoInput';
import SelettoreRegione from '../ui/SelettoreRegione';
import SelettoreMensilita from '../ui/SelettoreMensilita';
import BarraScomposizione from '../ui/BarraScomposizione';
import { calcolaStipendio } from '../../lib/irpef-engine';
import { formatCurrency, formatPercent, formatNumber } from '../../lib/format-it';
import { formatters } from '../../lib/format';
import { formatCurrency as formatCurrencyLocale, formatPercent as formatPercentLocale } from '../../lib/format';

const ORE_ANNO_STANDARD = 1720;

export default function CostoAziendale({ lang = 'it' }: { lang?: Lang }) {
  const tr = (it: string, en: string) => (lang === 'en' ? en : it);
  const { formatCurrency, formatPercent, formatNumber } = formatters(lang);
  const [ral, setRal] = useState(30_000);
  const [regione, setRegione] = useState('LOM');
  const [mensilita, setMensilita] = useState<12 | 13 | 14>(13);
  const [aliquotaINAIL, setAliquotaINAIL] = useState(0.4);
  const isInitialMount = useRef(true);

  // URL state
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const r = params.get('ral');
    if (r) setRal(parseInt(r, 10) || 30_000);
    const reg = params.get('regione');
    if (reg) setRegione(reg);
    const m = params.get('mensilita');
    if (m && [12, 13, 14].includes(Number(m))) setMensilita(Number(m) as 12 | 13 | 14);
    const inail = params.get('inail');
    if (inail) setAliquotaINAIL(parseFloat(inail) || 0.4);
    if (window.location.search) History.prototype.replaceState.call(window.history, {}, '', window.location.pathname);
    setTimeout(() => { isInitialMount.current = false; }, 0);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (isInitialMount.current) return;
    const url = new URL(window.location.href);
    url.searchParams.set('ral', String(ral));
    if (regione !== 'LOM') url.searchParams.set('regione', regione);
    else url.searchParams.delete('regione');
    if (mensilita !== 13) url.searchParams.set('mensilita', String(mensilita));
    else url.searchParams.delete('mensilita');
    if (aliquotaINAIL !== 0.4) url.searchParams.set('inail', String(aliquotaINAIL));
    else url.searchParams.delete('inail');
    History.prototype.replaceState.call(window.history, {}, '', url.toString());
  }, [ral, regione, mensilita, aliquotaINAIL]);

  const risultato = useMemo(() => {
    if (ral <= 0) return null;

    const stipendio = calcolaStipendio({ ral, regione, mensilita });

    const inailAnnuo = Math.round(ral * (aliquotaINAIL / 100) * 100) / 100;
    const costoTotale = Math.round((ral + stipendio.contributiINPSDatore + stipendio.tfrAnnuo + inailAnnuo) * 100) / 100;
    const costoMensile = Math.round((costoTotale / 12) * 100) / 100;
    const costoOrario = Math.round((costoTotale / ORE_ANNO_STANDARD) * 100) / 100;

    // Percentages
    const percINPS = stipendio.contributiINPSDatore / costoTotale;
    const percTFR = stipendio.tfrAnnuo / costoTotale;
    const percINAIL = inailAnnuo / costoTotale;
    const percRAL = ral / costoTotale;

    // Difference: employer cost vs netto
    const differenzaCostoNetto = costoTotale - stipendio.nettoAnnuo;
    const moltiplicatore = ral > 0 ? costoTotale / ral : 0;

    return {
      ...stipendio,
      inailAnnuo,
      costoTotale,
      costoMensile,
      costoOrario,
      percINPS,
      percTFR,
      percINAIL,
      percRAL,
      differenzaCostoNetto,
      moltiplicatore,
    };
  }, [ral, regione, mensilita, aliquotaINAIL]);

  return (
    <div className="space-y-8">
      {/* Input Section */}
      <div className="rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-6 sm:p-8">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-6">
          {tr("Inserisci i dati del dipendente", "Employee details")}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <CampoInput
            lang={lang}
            label={tr("RAL (Retribuzione Annua Lorda)", "RAL (gross annual salary)")}
            value={ral}
            onChange={setRal}
            min={0}
            max={300_000}
            suffix="€"
            helpText={tr("Stipendio lordo annuale del dipendente", "The employee's gross annual salary")}
          />
          <SelettoreRegione lang={lang} value={regione} onChange={setRegione} />
          <SelettoreMensilita lang={lang} value={mensilita} onChange={setMensilita} />
          <CampoInput
            lang={lang}
            label={tr("Aliquota INAIL", "INAIL rate")}
            value={aliquotaINAIL}
            onChange={setAliquotaINAIL}
            min={0.1}
            max={3}
            step={0.1}
            suffix="%"
            helpText={tr("Variabile per settore: ufficio ~0,4%, industria ~2,5%", "Depends on the sector: office work ~0.4%, industry ~2.5%")}
          />
        </div>
      </div>

      {/* Results */}
      {risultato && (
        <>
          {/* Hero Result Card */}
          <div className="rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 shadow-lg shadow-gray-200/50 dark:shadow-black/20 p-6 sm:p-8">
            <p className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
              {tr("Costo aziendale totale annuo", "Total yearly cost to the employer")}
            </p>
            <p className="text-4xl sm:text-5xl font-bold text-brand tracking-tight leading-tight">
              {formatCurrency(risultato.costoTotale)}
            </p>
            <p className="mt-2 text-base text-gray-600 dark:text-gray-400">
              {formatCurrency(risultato.costoMensile)}{tr('/mese', '/month')}
              <span className="mx-2 text-gray-300 dark:text-gray-600">|</span>
              {formatCurrency(risultato.costoOrario)}{tr('/ora', '/hour')}
              <span className="mx-2 text-gray-300 dark:text-gray-600">|</span>
              {mensilita} {tr('mensilità', 'payments a year')}
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center rounded-full bg-brand/10 dark:bg-brand/20 px-3 py-1 text-sm font-semibold text-brand">
                {tr('Moltiplicatore', 'Multiplier')}: x{formatNumber(risultato.moltiplicatore, 2)}
              </span>
              <span className="text-xs text-gray-500 dark:text-gray-400">
                {tr('rispetto alla RAL di', 'compared with a RAL of')} {formatCurrency(ral)}
              </span>
            </div>
          </div>

          {/* Quick Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-5">
              <p className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">{tr("Costo mensile", "Monthly cost")}</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{formatCurrency(risultato.costoMensile)}</p>
            </div>
            <div className="rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-5">
              <p className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">{tr("Costo orario", "Hourly cost")}</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{formatCurrency(risultato.costoOrario)}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{formatNumber(ORE_ANNO_STANDARD)} {tr('ore/anno', 'hours/year')}</p>
            </div>
            <div className="rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-5">
              <p className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">{tr("Netto dipendente", "Employee take-home")}</p>
              <p className="text-2xl font-bold text-green-600 dark:text-green-400">{formatCurrency(risultato.nettoMensile)}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{tr("/mese", "/month")}</p>
            </div>
            <div className="rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-5">
              <p className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">{tr("Cuneo fiscale", "Tax wedge")}</p>
              <p className="text-2xl font-bold text-red-600 dark:text-red-400">{formatCurrency(risultato.differenzaCostoNetto)}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{tr("costo - netto annuo", "cost minus annual net pay")}</p>
            </div>
          </div>

          {/* Breakdown Bar */}
          <div className="rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-6 sm:p-8">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-6">
              {tr("Composizione del costo aziendale", "What the employer pays for")}
            </h3>
            <BarraScomposizione
              lang={lang}
              total={risultato.costoTotale}
              items={[
                { label: 'RAL', value: ral, color: '#3b82f6' },
                { label: tr("INPS datore", "Employer INPS"), value: risultato.contributiINPSDatore, color: '#E63946' },
                { label: 'TFR', value: risultato.tfrAnnuo, color: '#f59e0b' },
                { label: 'INAIL', value: risultato.inailAnnuo, color: '#8b5cf6' },
              ]}
            />
          </div>

          {/* Detail Table */}
          <div className="rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-6 sm:p-8">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-6">
              {tr("Dettaglio completo dei costi", "Full cost breakdown")}
            </h3>
            <div className="space-y-1">
              {/* RAL */}
              <div className="flex justify-between items-center py-3 border-b border-gray-100 dark:border-gray-800">
                <div>
                  <span className="text-gray-900 dark:text-white font-medium">{tr("RAL (Retribuzione Annua Lorda)", "RAL (gross annual salary)")}</span>
                  <p className="text-xs text-gray-500 dark:text-gray-400">{tr("Stipendio lordo contrattuale", "Gross salary in the contract")}</p>
                </div>
                <span className="font-semibold text-gray-900 dark:text-white">{formatCurrency(ral)}</span>
              </div>

              {/* INPS Datore */}
              <div className="flex justify-between items-center py-3 border-b border-gray-100 dark:border-gray-800">
                <div>
                  <span className="text-gray-600 dark:text-gray-400">{tr("Contributi INPS datore (23,81%)", "Employer INPS contributions (23.81%)")}</span>
                  <p className="text-xs text-gray-500 dark:text-gray-400">{formatPercent(risultato.percINPS)} {tr('del costo totale', 'of total cost')}</p>
                </div>
                <span className="font-semibold text-red-600 dark:text-red-400">+ {formatCurrency(risultato.contributiINPSDatore)}</span>
              </div>

              {/* TFR */}
              <div className="flex justify-between items-center py-3 border-b border-gray-100 dark:border-gray-800">
                <div>
                  <span className="text-gray-600 dark:text-gray-400">TFR (RAL / 13,5)</span>
                  <p className="text-xs text-gray-500 dark:text-gray-400">{formatPercent(risultato.percTFR)} {tr('del costo totale', 'of total cost')}</p>
                </div>
                <span className="font-semibold text-red-600 dark:text-red-400">+ {formatCurrency(risultato.tfrAnnuo)}</span>
              </div>

              {/* INAIL */}
              <div className="flex justify-between items-center py-3 border-b border-gray-100 dark:border-gray-800">
                <div>
                  <span className="text-gray-600 dark:text-gray-400">{tr('Premio INAIL', 'INAIL premium')} ({formatNumber(aliquotaINAIL, 1)}% {tr('della RAL', 'of RAL')})</span>
                  <p className="text-xs text-gray-500 dark:text-gray-400">{formatPercent(risultato.percINAIL)} {tr('del costo totale', 'of total cost')}</p>
                </div>
                <span className="font-semibold text-red-600 dark:text-red-400">+ {formatCurrency(risultato.inailAnnuo)}</span>
              </div>

              {/* Total */}
              <div className="flex justify-between items-center py-4 bg-brand/5 dark:bg-brand/10 -mx-6 px-6 rounded-lg mt-2">
                <span className="font-bold text-gray-900 dark:text-white text-lg">{tr("Costo aziendale totale", "Total cost to the employer")}</span>
                <span className="text-2xl font-bold text-brand">{formatCurrency(risultato.costoTotale)}</span>
              </div>
            </div>

            {/* Monthly and hourly summary */}
            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-lg border border-gray-200 dark:border-gray-700 p-4">
                <p className="text-sm text-gray-500 dark:text-gray-400">{tr("Costo mensile", "Monthly cost")}</p>
                <p className="text-xl font-bold text-gray-900 dark:text-white">{formatCurrency(risultato.costoMensile)}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{tr("Costo totale / 12 mesi", "Total cost / 12 months")}</p>
              </div>
              <div className="rounded-lg border border-gray-200 dark:border-gray-700 p-4">
                <p className="text-sm text-gray-500 dark:text-gray-400">{tr("Costo orario", "Hourly cost")}</p>
                <p className="text-xl font-bold text-gray-900 dark:text-white">{formatCurrency(risultato.costoOrario)}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{lang === 'en' ? <>Based on a standard {formatNumber(ORE_ANNO_STANDARD)} hours/year</> : <>Basato su {formatNumber(ORE_ANNO_STANDARD)} ore/anno standard</>}</p>
              </div>
            </div>
          </div>

          {/* Cost vs Net comparison */}
          <div className="rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-6 sm:p-8">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
              {tr("Dal costo aziendale al netto in busta", "From employer cost to take-home pay")}
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-6">
              {tr("Quanto arriva effettivamente al dipendente rispetto a quanto spende l'azienda", "How much of what the employer spends actually reaches the employee")}
            </p>
            <div className="space-y-1">
              <div className="flex justify-between items-center py-3 border-b border-gray-100 dark:border-gray-800">
                <span className="text-gray-600 dark:text-gray-400">{tr("Costo aziendale totale", "Total cost to the employer")}</span>
                <span className="font-semibold text-gray-900 dark:text-white">{formatCurrency(risultato.costoTotale)}</span>
              </div>
              <div className="flex justify-between items-center py-3 border-b border-gray-100 dark:border-gray-800">
                <span className="text-gray-600 dark:text-gray-400">{tr("Contributi INPS (datore + dipendente)", "INPS contributions (employer + employee)")}</span>
                <span className="font-semibold text-red-600 dark:text-red-400">- {formatCurrency(risultato.contributiINPSDatore + risultato.contributiINPS)}</span>
              </div>
              <div className="flex justify-between items-center py-3 border-b border-gray-100 dark:border-gray-800">
                <span className="text-gray-600 dark:text-gray-400">{tr("TFR accantonato", "TFR set aside")}</span>
                <span className="font-semibold text-red-600 dark:text-red-400">- {formatCurrency(risultato.tfrAnnuo)}</span>
              </div>
              <div className="flex justify-between items-center py-3 border-b border-gray-100 dark:border-gray-800">
                <span className="text-gray-600 dark:text-gray-400">INAIL</span>
                <span className="font-semibold text-red-600 dark:text-red-400">- {formatCurrency(risultato.inailAnnuo)}</span>
              </div>
              <div className="flex justify-between items-center py-3 border-b border-gray-100 dark:border-gray-800">
                <span className="text-gray-600 dark:text-gray-400">{tr("IRPEF netta + addizionali", "Net IRPEF + surcharges")}</span>
                <span className="font-semibold text-red-600 dark:text-red-400">- {formatCurrency(risultato.irpefNetta + risultato.totaleAddizionali)}</span>
              </div>
              {risultato.trattamentoIntegrativo > 0 && (
                <div className="flex justify-between items-center py-3 border-b border-gray-100 dark:border-gray-800">
                  <span className="text-gray-600 dark:text-gray-400">{tr("Trattamento integrativo", "Trattamento integrativo (top-up bonus)")}</span>
                  <span className="font-semibold text-green-600 dark:text-green-400">+ {formatCurrency(risultato.trattamentoIntegrativo)}</span>
                </div>
              )}
              <div className="flex justify-between items-center py-4 bg-green-50 dark:bg-green-900/20 -mx-6 px-6 rounded-lg mt-2">
                <span className="font-bold text-gray-900 dark:text-white">{tr("Netto annuo dipendente", "Employee's annual take-home")}</span>
                <span className="text-xl font-bold text-green-600 dark:text-green-400">{formatCurrency(risultato.nettoAnnuo)}</span>
              </div>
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
                  {tr("Nota sul costo orario", "A note on the hourly cost")}
                </p>
                <p className="mt-1 text-sm text-blue-700 dark:text-blue-400">
                  {lang === 'en' ? (
                    <>The hourly cost of {formatCurrency(risultato.costoOrario)} is based on a standard {formatNumber(ORE_ANNO_STANDARD)} working hours a year (the usual international convention). That figure already includes paid holidays, leave and public holidays, so the real cost per productive hour can be noticeably higher, depending on absence and the hours actually worked.</>
                  ) : (
                    <>Il costo orario di {formatCurrency(risultato.costoOrario)} è calcolato su {formatNumber(ORE_ANNO_STANDARD)} ore
                  lavorative annue standard (convenzione internazionale). Questo valore include ferie, permessi e
                  festività già retribuite. Il costo effettivo per ora "produttiva" può essere
                  significativamente superiore, in base al tasso di assenteismo e alle ore effettivamente lavorate.</>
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
