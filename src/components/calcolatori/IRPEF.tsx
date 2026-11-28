import { useState, useEffect, useCallback } from 'react';
import {
  calcolaIRPEF,
  calcolaDetrazioneLavoroDipendente,
  calcolaCuneoFiscale,
  calcolaContributiINPS,
  calcolaAddizionaleComunale,
  aliquotaMarginale,
  calcolaTrattamentoIntegrativo,
} from '../../lib/irpef-engine';
import { calcolaAddizionaleRegionale } from '../../data/regioni';
import { formatCurrency, formatRate } from '../../lib/format-it';
import { formatters } from '../../lib/format';
import { formatCurrency as formatCurrencyLocale, formatPercent as formatPercentLocale } from '../../lib/format';
import { decodeState, pushState } from '../../lib/url-state';
import type { Lang } from '../../i18n/types';
import { t } from '../../i18n/index';
import CampoInput from '../ui/CampoInput';
import SelettoreRegione from '../ui/SelettoreRegione';
import BarraScomposizione from '../ui/BarraScomposizione';

export default function IRPEF({ lang = 'it' }: { lang?: Lang }) {
  const tr = (it: string, en: string) => (lang === 'en' ? en : it);
  const { formatCurrency, formatRate } = formatters(lang);
  const [reddito, setReddito] = useState(30_000);
  const [regione, setRegione] = useState('LOM');

  // Load from URL on mount
  useEffect(() => {
    const params = decodeState(window.location.search);
    if (params.ral) setReddito(params.ral);
    if (params.regione) setRegione(params.regione);
    if (window.location.search) History.prototype.replaceState.call(window.history, {}, '', window.location.pathname);
  }, []);

  // Sync to URL
  const syncURL = useCallback(
    (r: number, reg: string) => {
      pushState({ ral: r, regione: reg });
    },
    [],
  );

  const handleRedditoChange = useCallback(
    (val: number) => {
      setReddito(val);
      syncURL(val, regione);
    },
    [regione, syncURL],
  );

  const handleRegioneChange = useCallback(
    (val: string) => {
      setRegione(val);
      syncURL(reddito, val);
    },
    [reddito, syncURL],
  );

  // --- Calculations ---
  const contributiINPS = calcolaContributiINPS(reddito);
  const imponibileFiscale = reddito - contributiINPS;
  const cuneo = calcolaCuneoFiscale(imponibileFiscale);
  // La somma esente del cuneo fiscale non riduce l'imponibile: è pagata in aggiunta al netto
  const imponibilePerIRPEF = imponibileFiscale;

  const { irpefLorda, dettaglioScaglioni } = calcolaIRPEF(imponibilePerIRPEF);
  const detrazioneLavDip = calcolaDetrazioneLavoroDipendente(imponibileFiscale);

  const totalDetrazioni = detrazioneLavDip + cuneo.detrazione;
  const irpefNetta = Math.max(0, irpefLorda - totalDetrazioni);

  const addRegionale = regione
    ? calcolaAddizionaleRegionale(imponibileFiscale, regione)
    : 0;
  const addComunale = calcolaAddizionaleComunale(imponibileFiscale);

  const trattamentoIntegrativo = calcolaTrattamentoIntegrativo(
    imponibileFiscale,
    irpefLorda,
    detrazioneLavDip,
    detrazioneLavDip,
  );

  const totaleImposte =
    irpefNetta + addRegionale + addComunale - trattamentoIntegrativo;

  const aliquotaMedia = reddito > 0 ? totaleImposte / reddito : 0;
  const aliquotaMarg = aliquotaMarginale(imponibilePerIRPEF);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 dark:text-white tracking-tight">
          {tr('Calcolo IRPEF', 'IRPEF Calculator')} {new Date().getFullYear()}
        </h2>
        <p className="mt-2 text-lg text-gray-600 dark:text-gray-400">
          {tr("Inserisci il tuo reddito complessivo annuo per calcolare l'IRPEF dovuta con il dettaglio scaglione per scaglione.", "Enter your total annual income to see the IRPEF you owe, bracket by bracket.")}
        </p>
      </div>

      {/* Input section */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <CampoInput
          label={tr("Reddito complessivo annuo", "Total annual income")}
          value={reddito}
          onChange={handleRedditoChange}
          min={0}
          max={500_000}
          step={500}
          suffix="€"
          helpText={tr("Reddito lordo annuo (RAL o reddito complessivo)", "Gross annual income (RAL or total income)")}
          lang={lang}
        />
        <SelettoreRegione value={regione} onChange={handleRegioneChange} lang={lang} />
      </div>

      {/* Results */}
      {reddito > 0 && (
        <div className="space-y-8">
          {/* IRPEF breakdown table */}
          <div className="rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 shadow-lg shadow-gray-200/50 dark:shadow-black/20 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                {tr("Dettaglio IRPEF per scaglione", "IRPEF by tax bracket")}
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 dark:bg-gray-800/50">
                    <th className="px-6 py-3 text-left font-medium text-gray-500 dark:text-gray-400">
                      {tr("Scaglione", "Bracket")}
                    </th>
                    <th className="px-6 py-3 text-right font-medium text-gray-500 dark:text-gray-400">
                      {tr("Aliquota", "Rate")}
                    </th>
                    <th className="px-6 py-3 text-right font-medium text-gray-500 dark:text-gray-400">
                      {tr("Imponibile", "Taxable")}
                    </th>
                    <th className="px-6 py-3 text-right font-medium text-gray-500 dark:text-gray-400">
                      {tr("Imposta", "Tax")}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                  {dettaglioScaglioni.map((s, i) => (
                    <tr key={i} className="hover:bg-gray-50 dark:hover:bg-gray-800/30 transition-colors">
                      <td className="px-6 py-3 text-gray-700 dark:text-gray-300">
                        {lang === 'en' ? s.scaglione.replace('Oltre ', 'Over ').replace(/\./g, ',').replace(/(\d[\d,]*)/g, '€$1').replace(/ €$/, '') : s.scaglione}
                      </td>
                      <td className="px-6 py-3 text-right font-medium text-gray-900 dark:text-gray-100">
                        {formatRate(s.aliquota)}
                      </td>
                      <td className="px-6 py-3 text-right text-gray-700 dark:text-gray-300">
                        {formatCurrency(s.imponibileInScaglione)}
                      </td>
                      <td className="px-6 py-3 text-right font-medium text-gray-900 dark:text-gray-100">
                        {formatCurrency(s.impostaScaglione)}
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-gray-50 dark:bg-gray-800/50 font-semibold">
                    <td className="px-6 py-3 text-gray-900 dark:text-white" colSpan={3}>
                      {tr("IRPEF lorda", "Gross IRPEF")}
                    </td>
                    <td className="px-6 py-3 text-right text-gray-900 dark:text-white">
                      {formatCurrency(irpefLorda)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Detrazioni + IRPEF netta */}
          <div className="rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 shadow-lg shadow-gray-200/50 dark:shadow-black/20 p-6 sm:p-8">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              {tr("Detrazioni e IRPEF netta", "Tax credits and net IRPEF")}
            </h2>
            <div className="space-y-3">
              <Row lang={lang} label={tr("IRPEF lorda", "Gross IRPEF")} value={irpefLorda} />
              <Row lang={lang}
                label={tr("Detrazione lavoro dipendente", "Employee tax credit")}
                value={-detrazioneLavDip}
                highlight
              />
              {cuneo.detrazione > 0 && (
                <Row lang={lang}
                  label={tr("Detrazione cuneo fiscale", "Cuneo fiscale tax credit")}
                  value={-cuneo.detrazione}
                  highlight
                />
              )}
              {cuneo.sommaEsente > 0 && (
                <Row lang={lang}
                  label={tr("Somma esente cuneo fiscale", "Tax-free cuneo fiscale payment")}
                  value={cuneo.sommaEsente}
                  note={tr("(non tassata, si aggiunge al netto)", "(not taxed, added to your net pay)")}
                  muted
                />
              )}
              <div className="border-t border-gray-200 dark:border-gray-700 pt-3">
                <Row lang={lang} label={tr("IRPEF netta", "Net IRPEF")} value={irpefNetta} bold />
              </div>
            </div>
          </div>

          {/* Addizionali */}
          <div className="rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 shadow-lg shadow-gray-200/50 dark:shadow-black/20 p-6 sm:p-8">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              {tr("Addizionali e totale imposte", "Surcharges and total tax")}
            </h2>
            <div className="space-y-3">
              <Row lang={lang} label={tr("IRPEF netta", "Net IRPEF")} value={irpefNetta} />
              <Row lang={lang} label={tr("Addizionale regionale", "Regional surcharge")} value={addRegionale} />
              <Row lang={lang} label={tr("Addizionale comunale (media 0,8%)", "Municipal surcharge (0.8% average)")} value={addComunale} />
              {trattamentoIntegrativo > 0 && (
                <Row lang={lang}
                  label={tr("Trattamento integrativo", "Trattamento integrativo (top-up bonus)")}
                  value={-trattamentoIntegrativo}
                  highlight
                />
              )}
              <div className="border-t border-gray-200 dark:border-gray-700 pt-3">
                <Row lang={lang} label={tr("Totale imposte", "Total tax")} value={totaleImposte} bold />
              </div>
            </div>
          </div>

          {/* Tax rate summary */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-5 text-center">
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">
                {tr("Aliquota media effettiva", "Effective average rate")}
              </p>
              <p className="text-3xl font-bold text-brand">
                {formatRate(aliquotaMedia)}
              </p>
              <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                {tr("Imposte totali / reddito lordo", "Total tax / gross income")}
              </p>
            </div>
            <div className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-5 text-center">
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">
                {tr("Aliquota marginale", "Marginal rate")}
              </p>
              <p className="text-3xl font-bold text-gray-900 dark:text-white">
                {formatRate(aliquotaMarg)}
              </p>
              <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                {tr("Tassazione su ogni euro aggiuntivo", "Tax on each extra euro you earn")}
              </p>
            </div>
          </div>

          {/* Visual breakdown */}
          <div className="rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 shadow-lg shadow-gray-200/50 dark:shadow-black/20 p-6 sm:p-8">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              {tr("Scomposizione del reddito", "Where your income goes")}
            </h2>
            <BarraScomposizione
              lang={lang}
              total={reddito}
              items={[
                {
                  label: tr("Netto disponibile", "Take-home"),
                  value: reddito - contributiINPS - totaleImposte,
                  color: '#22C55E',
                },
                {
                  label: tr("Contributi INPS", "INPS contributions"),
                  value: contributiINPS,
                  color: '#3B82F6',
                },
                {
                  label: tr("IRPEF netta", "Net IRPEF"),
                  value: irpefNetta,
                  color: '#E63946',
                },
                {
                  label: tr("Addizionali", "Surcharges"),
                  value: addRegionale + addComunale,
                  color: '#F97316',
                },
              ]}
            />
          </div>
        </div>
      )}
    </div>
  );
}

// --- Helper sub-components ---

function Row({
  lang = 'it',
  label,
  value,
  bold,
  highlight,
  muted,
  note,
}: {
  lang?: Lang;
  label: string;
  value: number;
  bold?: boolean;
  highlight?: boolean;
  muted?: boolean;
  note?: string;
}) {
  return (
    <div className="flex items-center justify-between">
      <span
        className={[
          'text-sm',
          bold
            ? 'font-semibold text-gray-900 dark:text-white'
            : muted
              ? 'text-gray-400 dark:text-gray-500'
              : 'text-gray-600 dark:text-gray-400',
        ].join(' ')}
      >
        {label}
        {note && (
          <span className="ml-1 text-xs text-gray-400 dark:text-gray-500">
            {note}
          </span>
        )}
      </span>
      <span
        className={[
          'text-sm font-medium tabular-nums',
          bold
            ? 'text-lg font-bold text-gray-900 dark:text-white'
            : highlight
              ? 'text-green-600 dark:text-green-400'
              : 'text-gray-900 dark:text-gray-100',
        ].join(' ')}
      >
        {formatters(lang).formatCurrency(value)}
      </span>
    </div>
  );
}
