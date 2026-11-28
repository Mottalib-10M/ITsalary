import { useState, useMemo } from 'react';
import CampoInput from '../ui/CampoInput';
import { calcolaPlusvalenzaImmobiliare } from '../../lib/finanz-engine';
import { formatCurrency, formatPercent } from '../../lib/format-it';
import { formatters } from '../../lib/format';
import type { Lang } from '../../i18n/types';

/** IRPEF 2026 marginal rates for the dropdown */
const ALIQUOTE_IRPEF = [
  { label: '23% (reddito fino a 28.000 €)', value: 0.23 },
  { label: '33% (reddito 28.001 - 50.000 €)', value: 0.33 },
  { label: '43% (reddito oltre 50.000 €)', value: 0.43 },
];

export default function PlusvalenzaImmobiliare({ lang = 'it' }: { lang?: Lang }) {
  const tr = (it: string, en: string) => (lang === 'en' ? en : it);
  const { formatCurrency, formatPercent } = formatters(lang);
  const [prezzoVendita, setPrezzoVendita] = useState(280_000);
  const [prezzoAcquisto, setPrezzoAcquisto] = useState(200_000);
  const [costiAcquisto, setCostiAcquisto] = useState(15_000);
  const [costiRistrutturazione, setCostiRistrutturazione] = useState(10_000);
  const [anniPossesso, setAnniPossesso] = useState(3);
  const [aliquotaIdx, setAliquotaIdx] = useState(1);

  const aliquotaIRPEF = ALIQUOTE_IRPEF[aliquotaIdx].value;

  const risultato = useMemo(
    () =>
      calcolaPlusvalenzaImmobiliare({
        prezzoVendita,
        prezzoAcquisto,
        costiAcquisto,
        costiRistrutturazione,
        anniPossesso,
        tipoTassazione: 'sostitutiva',
        aliquotaIRPEFMarginale: aliquotaIRPEF,
      }),
    [prezzoVendita, prezzoAcquisto, costiAcquisto, costiRistrutturazione, anniPossesso, aliquotaIRPEF],
  );

  const convieneSostitutiva = risultato.risparmioSostitutiva > 0;

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      {/* ── Left column: Inputs ── */}
      <div className="space-y-6">
        <div className="rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-5">
            {tr("Dati della compravendita", "The sale")}
          </h2>

          <div className="space-y-4">
            <CampoInput
              lang={lang}
              label={tr("Prezzo di vendita", "Sale price")}
              value={prezzoVendita}
              onChange={setPrezzoVendita}
              min={0}
              max={10_000_000}
              step={1000}
              prefix="€"
            />

            <CampoInput
              lang={lang}
              label={tr("Prezzo di acquisto originale", "Original purchase price")}
              value={prezzoAcquisto}
              onChange={setPrezzoAcquisto}
              min={0}
              max={10_000_000}
              step={1000}
              prefix="€"
            />

            <CampoInput
              lang={lang}
              label={tr("Costi di acquisto documentati", "Documented buying costs")}
              value={costiAcquisto}
              onChange={setCostiAcquisto}
              min={0}
              max={500_000}
              step={500}
              prefix="€"
              helpText={tr("Notaio, agenzia, imposte di registro, IVA", "Notary, agent, registration tax, VAT")}
            />

            <CampoInput
              lang={lang}
              label={tr("Costi di ristrutturazione documentati", "Documented renovation costs")}
              value={costiRistrutturazione}
              onChange={setCostiRistrutturazione}
              min={0}
              max={1_000_000}
              step={500}
              prefix="€"
              helpText={tr("Solo interventi con fattura e pagamento tracciabile", "Only work with an invoice and a traceable payment")}
            />

            <CampoInput
              lang={lang}
              label={tr("Anni di possesso", "Years owned")}
              value={anniPossesso}
              onChange={(v) => setAnniPossesso(Math.round(v))}
              min={0}
              max={50}
              step={1}
              suffix={tr("anni", "years")}
            />

            {/* Aliquota IRPEF marginale dropdown */}
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="aliquota-irpef"
                className="text-sm font-medium text-gray-700 dark:text-gray-300"
              >
                {tr("Aliquota IRPEF marginale", "Marginal IRPEF rate")}
              </label>
              <select
                id="aliquota-irpef"
                value={aliquotaIdx}
                onChange={(e) => setAliquotaIdx(Number(e.target.value))}
                className="rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 py-2.5 px-3 text-sm font-medium text-gray-900 dark:text-gray-100 outline-none transition-colors focus:border-brand focus:ring-2 focus:ring-brand/20"
              >
                {ALIQUOTE_IRPEF.map((a, i) => (
                  <option key={a.value} value={i}>
                    {tr(a.label, a.label.replace('reddito fino a 28.000 €', 'income up to €28,000').replace('reddito 28.001 - 50.000 €', 'income €28,001-€50,000').replace('reddito oltre 50.000 €', 'income over €50,000'))}
                  </option>
                ))}
              </select>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                {tr("Per confrontare la tassazione ordinaria con l'imposta sostitutiva", "Used to compare ordinary taxation with the flat substitute tax")}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* ── Right column: Results ── */}
      <div className="space-y-6">
        {/* Esenzione per 5 anni */}
        {risultato.esentePer5Anni && (
          <div className="rounded-2xl border border-green-200 dark:border-green-800 bg-green-50 dark:bg-green-900/20 p-5">
            <div className="flex gap-3">
              <svg className="h-5 w-5 shrink-0 text-green-500 mt-0.5" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm3.857-9.809a.75.75 0 0 0-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 1 0-1.06 1.061l2.5 2.5a.75.75 0 0 0 1.137-.089l4-5.5Z" clipRule="evenodd" />
              </svg>
              <div>
                <p className="font-semibold text-green-800 dark:text-green-300 text-sm">
                  {tr("Plusvalenza ESENTE da imposte", "Capital gain is TAX-FREE")}
                </p>
                <p className="mt-1 text-sm text-green-700 dark:text-green-400">
                  {lang === 'en' ? (
                    <>You have owned the property for more than 5 years ({anniPossesso} years). Under art. 67(1)(b) of the TUIR the gain is fully tax-free, so there is no tax to pay on the sale.</>
                  ) : (
                    <>Hai posseduto l'immobile per più di 5 anni ({anniPossesso} anni).
                  La plusvalenza è completamente esente da imposte ai sensi dell'art. 67,
                  comma 1, lett. b) del TUIR. Non devi pagare nessuna imposta sulla vendita.</>
                  )}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Plusvalenza prominente */}
        <div className="rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 shadow-lg shadow-gray-200/50 dark:shadow-black/20 p-6 sm:p-8">
          <p className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
            {tr("Plusvalenza imponibile", "Taxable capital gain")}
          </p>
          <p className="text-4xl sm:text-5xl font-bold text-brand tracking-tight leading-tight">
            {formatCurrency(risultato.plusvalenza)}
          </p>

          {risultato.plusvalenza === 0 && !risultato.esentePer5Anni && (
            <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
              {tr("Nessuna plusvalenza: il prezzo di vendita non supera il costo complessivo di acquisto.", "No capital gain: the sale price doesn't exceed what the property cost you in total.")}
            </p>
          )}

          {!risultato.esentePer5Anni && risultato.plusvalenza > 0 && (
            <div className="mt-6 grid grid-cols-2 gap-4 border-t border-gray-200 dark:border-gray-700 pt-5">
              <div>
                <p className="text-xs text-gray-500 dark:text-gray-400">{tr("Imposta sostitutiva (26%)", "Substitute tax (26%)")}</p>
                <p className="text-lg font-semibold text-gray-900 dark:text-white">
                  {formatCurrency(risultato.impostaSostitutiva)}
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-500 dark:text-gray-400">Tassazione ordinaria ({formatPercent(aliquotaIRPEF)})</p>
                <p className="text-lg font-semibold text-gray-900 dark:text-white">
                  {formatCurrency(risultato.impostaOrdinaria)}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Confronto sostitutiva vs ordinaria */}
        {!risultato.esentePer5Anni && risultato.plusvalenza > 0 && (
          <div className="rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-6 shadow-sm">
            <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-4">
              {tr("Confronto opzioni di tassazione", "Your tax options side by side")}
            </h3>
            <div className="space-y-3">
              {/* Opzione sostitutiva */}
              <div className={[
                'rounded-xl border p-4',
                convieneSostitutiva
                  ? 'border-green-200 dark:border-green-800 bg-green-50 dark:bg-green-900/20'
                  : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800',
              ].join(' ')}>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-semibold text-gray-900 dark:text-white">
                    {tr("Imposta sostitutiva 26%", "26% substitute tax")}
                  </span>
                  {convieneSostitutiva && (
                    <span className="text-xs font-medium text-green-700 dark:text-green-400 bg-green-100 dark:bg-green-900/40 px-2 py-0.5 rounded-full">
                      {tr("più conveniente", "better option")}
                    </span>
                  )}
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600 dark:text-gray-400">{tr("Imposta da pagare", "Tax to pay")}</span>
                  <span className="font-medium text-gray-900 dark:text-white">{formatCurrency(risultato.impostaSostitutiva)}</span>
                </div>
                <div className="flex justify-between text-sm mt-1">
                  <span className="text-gray-600 dark:text-gray-400">{tr("Netto dopo imposte", "Net after tax")}</span>
                  <span className="font-semibold text-gray-900 dark:text-white">{formatCurrency(risultato.nettoDopoImpostaSostitutiva)}</span>
                </div>
              </div>

              {/* Opzione ordinaria */}
              <div className={[
                'rounded-xl border p-4',
                !convieneSostitutiva
                  ? 'border-green-200 dark:border-green-800 bg-green-50 dark:bg-green-900/20'
                  : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800',
              ].join(' ')}>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-semibold text-gray-900 dark:text-white">
                    {tr('Tassazione ordinaria IRPEF', 'Ordinary IRPEF taxation')} ({formatPercent(aliquotaIRPEF)})
                  </span>
                  {!convieneSostitutiva && (
                    <span className="text-xs font-medium text-green-700 dark:text-green-400 bg-green-100 dark:bg-green-900/40 px-2 py-0.5 rounded-full">
                      {tr("più conveniente", "better option")}
                    </span>
                  )}
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600 dark:text-gray-400">{tr("Imposta da pagare", "Tax to pay")}</span>
                  <span className="font-medium text-gray-900 dark:text-white">{formatCurrency(risultato.impostaOrdinaria)}</span>
                </div>
                <div className="flex justify-between text-sm mt-1">
                  <span className="text-gray-600 dark:text-gray-400">{tr("Netto dopo imposte", "Net after tax")}</span>
                  <span className="font-semibold text-gray-900 dark:text-white">{formatCurrency(risultato.nettoDopoImpostaOrdinaria)}</span>
                </div>
              </div>

              {/* Differenza */}
              {risultato.risparmioSostitutiva !== 0 && (
                <div className="text-center pt-2">
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    {lang === 'en' ? <>Choosing {convieneSostitutiva ? 'the substitute tax' : 'ordinary taxation'} saves you</> : <>Scegliendo l'opzione {convieneSostitutiva ? 'sostitutiva' : 'ordinaria'} risparmi</>}
                  </p>
                  <p className="text-lg font-bold text-green-600 dark:text-green-400">
                    {formatCurrency(Math.abs(risultato.risparmioSostitutiva))}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Riepilogo dettagliato */}
        <div className="rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-6 shadow-sm">
          <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-4">
            {tr("Dettaglio calcolo plusvalenza", "How the gain is worked out")}
          </h3>
          <div className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-600 dark:text-gray-400">{tr("Prezzo di vendita", "Sale price")}</span>
              <span className="font-medium text-gray-900 dark:text-white">{formatCurrency(prezzoVendita)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600 dark:text-gray-400">{tr("Prezzo di acquisto", "Purchase price")}</span>
              <span className="font-medium text-gray-900 dark:text-white">- {formatCurrency(prezzoAcquisto)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600 dark:text-gray-400">{tr("Costi di acquisto documentati", "Documented buying costs")}</span>
              <span className="font-medium text-gray-900 dark:text-white">- {formatCurrency(costiAcquisto)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600 dark:text-gray-400">{tr("Costi di ristrutturazione documentati", "Documented renovation costs")}</span>
              <span className="font-medium text-gray-900 dark:text-white">- {formatCurrency(costiRistrutturazione)}</span>
            </div>
            <div className="flex justify-between border-t border-gray-200 dark:border-gray-700 pt-3">
              <span className="font-semibold text-gray-900 dark:text-white">{tr("Plusvalenza", "Capital gain")}</span>
              <span className="font-bold text-brand">{formatCurrency(risultato.plusvalenza)}</span>
            </div>
            {risultato.esentePer5Anni && (
              <div className="flex justify-between">
                <span className="text-green-600 dark:text-green-400 font-medium">{tr("Esente (possesso > 5 anni)", "Exempt (owned more than 5 years)")}</span>
                <span className="font-semibold text-green-600 dark:text-green-400">{tr('0,00 €', '€0.00')}</span>
              </div>
            )}
          </div>
        </div>

        {/* Warning: prima casa */}
        {!risultato.esentePer5Anni && anniPossesso <= 5 && (
          <div className="rounded-2xl border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-900/20 p-5">
            <div className="flex gap-3">
              <svg className="h-5 w-5 shrink-0 text-blue-500 mt-0.5" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0Zm-7-4a1 1 0 1 1-2 0 1 1 0 0 1 2 0ZM9 9a.75.75 0 0 0 0 1.5h.253a.25.25 0 0 1 .244.304l-.459 2.066A1.75 1.75 0 0 0 10.747 15H11a.75.75 0 0 0 0-1.5h-.253a.25.25 0 0 1-.244-.304l.459-2.066A1.75 1.75 0 0 0 9.253 9H9Z" clipRule="evenodd" />
              </svg>
              <div>
                <p className="font-semibold text-blue-800 dark:text-blue-300 text-sm">
                  {tr("Esenzione per abitazione principale", "Main-home exemption")}
                </p>
                <p className="mt-1 text-sm text-blue-700 dark:text-blue-400">
                  {tr("Se l'immobile è stato adibito ad abitazione principale per la maggior parte del periodo di possesso, la plusvalenza è esente anche entro i 5 anni. Questa esenzione si applica automaticamente se hai avuto la residenza nell'immobile per oltre la metà del tempo di possesso. Il calcolatore mostra lo scenario peggiore (senza esenzione prima casa).", "If the property was your main home for most of the time you owned it, the gain is tax-free even within 5 years. This applies automatically when you were resident there for more than half the ownership period. The calculator shows the worst case (no main-home exemption).")}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
