import { useState, useMemo } from 'react';
import CampoInput from '../ui/CampoInput';
import { calcolaAffittoVsAcquisto } from '../../lib/finanz-engine';
import { formatCurrency, formatNumber } from '../../lib/format-it';
import { formatters } from '../../lib/format';
import type { Lang } from '../../i18n/types';

export default function AffittoVsAcquisto({ lang = 'it' }: { lang?: Lang }) {
  const tr = (it: string, en: string) => (lang === 'en' ? en : it);
  const { formatCurrency, formatNumber } = formatters(lang);
  const [valoreImmobile, setValoreImmobile] = useState(250_000);
  const [anticipoAcquisto, setAnticipoAcquisto] = useState(50_000);
  const [tassoMutuoPercent, setTassoMutuoPercent] = useState(3.5);
  const [durataMutuo, setDurataMutuo] = useState(25);
  const [affittoMensile, setAffittoMensile] = useState(1_200);
  const [crescitaAffittoPercent, setCrescitaAffittoPercent] = useState(2);
  const [crescitaValorePercent, setCrescitaValorePercent] = useState(2);
  const [costiAcquistoPercent, setCostiAcquistoPercent] = useState(8);
  const [speseCondominiali, setSpeseCondominiali] = useState(150);
  const [imu, setImu] = useState(0);
  const [manutenzioneAnnua, setManutenzioneAnnua] = useState(2_500);
  const [rendimentoAlternativoPercent, setRendimentoAlternativoPercent] = useState(5);
  const [orizzonteAnni, setOrizzonteAnni] = useState(20);
  const [mostraAvanzate, setMostraAvanzate] = useState(false);

  const risultato = useMemo(
    () =>
      calcolaAffittoVsAcquisto({
        valoreImmobile,
        anticipoAcquisto,
        tassoMutuo: tassoMutuoPercent / 100,
        durataMutuo,
        affittoMensile,
        crescitaAffitto: crescitaAffittoPercent / 100,
        crescitaValore: crescitaValorePercent / 100,
        costiAcquisto: costiAcquistoPercent / 100,
        speseCondominiali,
        imu,
        manutenzioneAnnua,
        rendimentoAlternativo: rendimentoAlternativoPercent / 100,
        orizzonteAnni,
      }),
    [
      valoreImmobile, anticipoAcquisto, tassoMutuoPercent, durataMutuo,
      affittoMensile, crescitaAffittoPercent, crescitaValorePercent,
      costiAcquistoPercent, speseCondominiali, imu, manutenzioneAnnua,
      rendimentoAlternativoPercent, orizzonteAnni,
    ],
  );

  const acquistoPiuConveniente = risultato.risparmiAcquisto > 0;

  // Max value for chart
  const maxCosto = useMemo(
    () =>
      Math.max(
        ...risultato.evoluzione.map((e) => Math.max(Math.abs(e.costoAffitto), Math.abs(e.costoAcquisto))),
        1,
      ),
    [risultato],
  );

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      {/* ── Left column: Inputs ── */}
      {/* Colonna dei parametri fissa (se lo schermo è abbastanza alto, vedi global.css) : niente vuoto accanto ai risultati (§10) */}
      <div className="space-y-6 colonna-parametri">
        <div className="rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-5">
            {tr("Parametri dell'immobile", "The property")}
          </h2>

          <div className="space-y-4">
            <CampoInput
              lang={lang}
              label={tr("Valore immobile", "Property price")}
              value={valoreImmobile}
              onChange={setValoreImmobile}
              min={30_000}
              max={5_000_000}
              step={5000}
              prefix="€"
            />

            <CampoInput
              lang={lang}
              label={tr("Anticipo (down payment)", "Down payment")}
              value={anticipoAcquisto}
              onChange={setAnticipoAcquisto}
              min={0}
              max={valoreImmobile}
              step={5000}
              prefix="€"
              helpText={`${formatNumber(valoreImmobile > 0 ? (anticipoAcquisto / valoreImmobile) * 100 : 0, 1)}% ${tr('del valore', 'of the price')}`}
            />

            <CampoInput
              lang={lang}
              label={tr("Tasso mutuo annuo", "Mortgage rate")}
              value={tassoMutuoPercent}
              onChange={setTassoMutuoPercent}
              min={0}
              max={15}
              step={0.1}
              suffix="%"
            />

            <CampoInput
              lang={lang}
              label={tr("Durata mutuo", "Mortgage term")}
              value={durataMutuo}
              onChange={(v) => setDurataMutuo(Math.round(v))}
              min={5}
              max={40}
              step={1}
              suffix={tr("anni", "years")}
            />

            <CampoInput
              lang={lang}
              label={tr("Affitto mensile", "Monthly rent")}
              value={affittoMensile}
              onChange={setAffittoMensile}
              min={100}
              max={10_000}
              step={50}
              prefix="€"
            />

            <CampoInput
              lang={lang}
              label={tr("Orizzonte di confronto", "Compare over")}
              value={orizzonteAnni}
              onChange={(v) => setOrizzonteAnni(Math.round(v))}
              min={1}
              max={40}
              step={1}
              suffix={tr("anni", "years")}
            />
          </div>
        </div>

        {/* Advanced parameters */}
        <div className="rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-6 shadow-sm">
          <button
            type="button"
            onClick={() => setMostraAvanzate(!mostraAvanzate)}
            className="flex w-full items-center justify-between text-sm font-semibold text-gray-900 dark:text-white"
          >
            {tr("Parametri avanzati", "More assumptions")}
            <svg
              className={`h-5 w-5 transition-transform ${mostraAvanzate ? 'rotate-180' : ''}`}
              viewBox="0 0 20 20"
              fill="currentColor"
            >
              <path
                fillRule="evenodd"
                d="M5.22 8.22a.75.75 0 0 1 1.06 0L10 11.94l3.72-3.72a.75.75 0 1 1 1.06 1.06l-4.25 4.25a.75.75 0 0 1-1.06 0L5.22 9.28a.75.75 0 0 1 0-1.06Z"
                clipRule="evenodd"
              />
            </svg>
          </button>

          {mostraAvanzate && (
            <div className="mt-4 space-y-4">
              <CampoInput
              lang={lang}
                label={tr("Crescita annua affitto", "Yearly rent increase")}
                value={crescitaAffittoPercent}
                onChange={setCrescitaAffittoPercent}
                min={0}
                max={10}
                step={0.1}
                suffix="%"
                helpText={tr("Tasso annuo di crescita del canone d'affitto", "How much the rent goes up each year")}
              />

              <CampoInput
              lang={lang}
                label={tr("Rivalutazione annua immobile", "Yearly price growth")}
                value={crescitaValorePercent}
                onChange={setCrescitaValorePercent}
                min={-5}
                max={10}
                step={0.1}
                suffix="%"
                helpText={tr("Apprezzamento annuo del valore dell'immobile", "How much the property gains in value each year")}
              />

              <CampoInput
              lang={lang}
                label={tr("Costi di acquisto", "Buying costs")}
                value={costiAcquistoPercent}
                onChange={setCostiAcquistoPercent}
                min={0}
                max={15}
                step={0.5}
                suffix="%"
                helpText={tr("Notaio, agenzia, imposte registro/IVA (% del valore)", "Notary, agent, registration tax or VAT (% of the price)")}
              />

              <CampoInput
              lang={lang}
                label={tr("Spese condominiali mensili", "Monthly service charges")}
                value={speseCondominiali}
                onChange={setSpeseCondominiali}
                min={0}
                max={2000}
                step={10}
                prefix="€"
              />

              <CampoInput
              lang={lang}
                label={tr("IMU annuale", "IMU (yearly property tax)")}
                value={imu}
                onChange={setImu}
                min={0}
                max={10_000}
                step={100}
                prefix="€"
                helpText={tr("0 per prima casa (escluse categorie di lusso)", "0 for a main home (luxury categories excepted)")}
              />

              <CampoInput
              lang={lang}
                label={tr("Manutenzione annua", "Yearly maintenance")}
                value={manutenzioneAnnua}
                onChange={setManutenzioneAnnua}
                min={0}
                max={50_000}
                step={250}
                prefix="€"
                helpText={tr("Stima delle spese di manutenzione ordinaria annue", "Rough yearly cost of routine upkeep")}
              />

              <CampoInput
              lang={lang}
                label={tr("Rendimento investimento alternativo", "Return if you invested instead")}
                value={rendimentoAlternativoPercent}
                onChange={setRendimentoAlternativoPercent}
                min={0}
                max={15}
                step={0.5}
                suffix="%"
                helpText={tr("Rendimento atteso se l'anticipo fosse investito", "What the down payment could earn if invested")}
              />
            </div>
          )}
        </div>
      </div>

      {/* ── Right column: Results ── */}
      <div className="space-y-6">
        {/* Verdict */}
        <div className="rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 shadow-lg shadow-gray-200/50 dark:shadow-black/20 p-6 sm:p-8">
          <p className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
            {lang === 'en' ? <>Over {orizzonteAnni} years, the better choice is</> : <>In {orizzonteAnni} anni conviene</>}
          </p>
          <p className="text-3xl sm:text-4xl font-bold text-brand tracking-tight leading-tight">
            {acquistoPiuConveniente ? tr("Acquistare", "Buying") : tr("Affittare", "Renting")}
          </p>
          <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
            {tr('Risparmio netto stimato', 'Estimated net saving')}:{' '}
            <span className="font-semibold text-green-600 dark:text-green-400">
              {formatCurrency(Math.abs(risultato.risparmiAcquisto))}
            </span>
          </p>

          {risultato.breakevenAnni > 0 && (
            <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
              {tr('Punto di pareggio (breakeven)', 'Break-even point')}:{' '}
              <span className="font-semibold text-gray-900 dark:text-white">
                {tr('anno', 'year')} {risultato.breakevenAnni}
              </span>
            </p>
          )}
          {risultato.breakevenAnni === 0 && (
            <p className="mt-1 text-sm text-amber-600 dark:text-amber-400">
              {tr("L'acquisto non raggiunge il pareggio nell'orizzonte considerato", "Buying doesn't break even within this period")}
            </p>
          )}
        </div>

        {/* Side-by-side summary */}
        <div className="grid grid-cols-2 gap-4">
          <div className={`rounded-2xl border p-5 ${
            !acquistoPiuConveniente
              ? 'border-green-300 dark:border-green-700 bg-green-50 dark:bg-green-900/20'
              : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900'
          }`}>
            <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
              {tr("Costo netto affitto", "Net cost of renting")}
            </p>
            <p className="text-xl font-bold text-gray-900 dark:text-white">
              {formatCurrency(risultato.costoTotaleAffitto)}
            </p>
          </div>
          <div className={`rounded-2xl border p-5 ${
            acquistoPiuConveniente
              ? 'border-green-300 dark:border-green-700 bg-green-50 dark:bg-green-900/20'
              : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900'
          }`}>
            <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
              {tr("Costo netto acquisto", "Net cost of buying")}
            </p>
            <p className="text-xl font-bold text-gray-900 dark:text-white">
              {formatCurrency(risultato.costoTotaleAcquisto)}
            </p>
          </div>
        </div>

        {/* Evolution chart */}
        <div className="rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-6 shadow-sm">
          <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-4">
            {tr("Evoluzione costo netto nel tempo", "Net cost over time")}
          </h3>
          <div className="space-y-1.5 max-h-80 overflow-y-auto pr-1">
            {risultato.evoluzione.map((e) => {
              const affittoPct = maxCosto > 0 ? (Math.abs(e.costoAffitto) / maxCosto) * 100 : 0;
              const acquistoPct = maxCosto > 0 ? (Math.abs(e.costoAcquisto) / maxCosto) * 100 : 0;
              return (
                <div key={e.anno} className="space-y-0.5">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="w-10 text-right text-gray-500 dark:text-gray-400 shrink-0">
                      A{e.anno}
                    </span>
                    <div className="flex flex-1 h-3 rounded overflow-hidden bg-gray-100 dark:bg-gray-800">
                      <div
                        className="bg-blue-500 dark:bg-blue-400 transition-all duration-300"
                        style={{ width: `${affittoPct.toFixed(1)}%` }}
                        title={`${tr("Affitto", "Renting")}: ${formatCurrency(e.costoAffitto)}`}
                      />
                    </div>
                    <span className="w-24 text-right text-gray-600 dark:text-gray-400 shrink-0">
                      {formatCurrency(e.costoAffitto)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="w-10 shrink-0" />
                    <div className="flex flex-1 h-3 rounded overflow-hidden bg-gray-100 dark:bg-gray-800">
                      <div
                        className="bg-brand transition-all duration-300"
                        style={{ width: `${acquistoPct.toFixed(1)}%` }}
                        title={`${tr("Acquisto", "Buying")}: ${formatCurrency(e.costoAcquisto)}`}
                      />
                    </div>
                    <span className="w-24 text-right text-gray-600 dark:text-gray-400 shrink-0">
                      {formatCurrency(e.costoAcquisto)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-3 flex gap-4 text-xs text-gray-500 dark:text-gray-400">
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-sm bg-blue-500 dark:bg-blue-400" />
              {tr("Affitto", "Renting")}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-sm bg-brand" />
              {tr("Acquisto", "Buying")}
            </span>
          </div>
        </div>

        {/* Year-by-year table */}
        <div className="rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-6 shadow-sm">
          <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-4">
            {tr("Tabella evoluzione annuale", "Year-by-year table")}
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-gray-200 dark:border-gray-700 text-left text-gray-500 dark:text-gray-400">
                  <th className="pb-2 pr-3 font-medium">{tr("Anno", "Year")}</th>
                  <th className="pb-2 pr-3 font-medium text-right">{tr("Costo affitto", "Renting cost")}</th>
                  <th className="pb-2 pr-3 font-medium text-right">{tr("Costo acquisto", "Buying cost")}</th>
                  <th className="pb-2 font-medium text-right">{tr("Valore immobile", "Property price")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {risultato.evoluzione.map((e) => (
                  <tr
                    key={e.anno}
                    className={
                      e.costoAcquisto < e.costoAffitto
                        ? 'text-green-700 dark:text-green-400'
                        : 'text-gray-700 dark:text-gray-300'
                    }
                  >
                    <td className="py-1.5 pr-3">{e.anno}</td>
                    <td className="py-1.5 pr-3 text-right">{formatCurrency(e.costoAffitto)}</td>
                    <td className="py-1.5 pr-3 text-right">{formatCurrency(e.costoAcquisto)}</td>
                    <td className="py-1.5 text-right font-medium">{formatCurrency(e.valoreImmobile)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
