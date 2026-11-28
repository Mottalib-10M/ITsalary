import { useState, useMemo } from 'react';
import CampoInput from '../ui/CampoInput';
import { calcolaISEE } from '../../lib/finanz-engine';
import { formatCurrency, formatNumber } from '../../lib/format-it';
import { formatters } from '../../lib/format';
import type { Lang } from '../../i18n/types';

const FASCE_EN: Record<string, string> = {
  "Fascia minima: accesso a bonus sociali (elettricità, gas, acqua), carta acquisti, bonus asilo nido massimo": "Lowest band: social bonuses (electricity, gas, water), carta acquisti, the maximum nursery bonus",
  "Accesso a sussidi sociali, agevolazioni tariffarie, contributi per affitto": "Social benefits, reduced utility tariffs, help with rent",
  "Accesso a bonus vari, agevolazioni universitarie massime, riduzione mense scolastiche": "Various bonuses, the largest university fee reductions, cheaper school meals",
  "Agevolazioni universitarie parziali, riduzioni tariffarie, accesso a bandi regionali": "Partial university fee reductions, lower tariffs, regional grant schemes",
  "Agevolazioni universitarie ridotte, accesso a Fondo Garanzia Prima Casa giovani under 36": "Smaller university fee reductions, the Fondo Garanzia Prima Casa for under-36s",
  "Nessuna agevolazione legata all'ISEE. Possibili comunque detrazioni fiscali ordinarie": "No ISEE-linked benefits. Ordinary tax credits may still apply"
};

export default function ISEE({ lang = 'it' }: { lang?: Lang }) {
  const tr = (it: string, en: string) => (lang === 'en' ? en : it);
  const { formatCurrency, formatNumber } = formatters(lang);
  const [redditoComplessivo, setRedditoComplessivo] = useState(28_000);
  const [patrimonioMobiliare, setPatrimonioMobiliare] = useState(12_000);
  const [patrimonioImmobiliare, setPatrimonioImmobiliare] = useState(120_000);
  const [mutuoResiduo, setMutuoResiduo] = useState(80_000);
  const [affittoAnnuo, setAffittoAnnuo] = useState(0);
  const [componentiFamiglia, setComponentiFamiglia] = useState(4);
  const [figliMinorenni, setFigliMinorenni] = useState(2);
  const [figliMaggioriConviventi, setFigliMaggioriConviventi] = useState(0);
  const [disabili, setDisabili] = useState(0);
  const [genitoreUnico, setGenitoreUnico] = useState(false);

  const risultato = useMemo(
    () =>
      calcolaISEE({
        redditoComplessivo,
        patrimonioMobiliare,
        patrimonioImmobiliare,
        mutuoResiduo,
        affittoAnnuo,
        componentiFamiglia,
        figliMinorenni,
        figliMaggioriConviventi,
        disabili,
        genitoreUnico,
      }),
    [
      redditoComplessivo,
      patrimonioMobiliare,
      patrimonioImmobiliare,
      mutuoResiduo,
      affittoAnnuo,
      componentiFamiglia,
      figliMinorenni,
      figliMaggioriConviventi,
      disabili,
      genitoreUnico,
    ],
  );

  // Determine fascia color
  const fasciaColor = useMemo(() => {
    if (risultato.isee <= 6_000) return 'text-green-600 dark:text-green-400';
    if (risultato.isee <= 9_530) return 'text-green-600 dark:text-green-400';
    if (risultato.isee <= 15_000) return 'text-blue-600 dark:text-blue-400';
    if (risultato.isee <= 20_000) return 'text-blue-600 dark:text-blue-400';
    if (risultato.isee <= 40_000) return 'text-amber-600 dark:text-amber-400';
    return 'text-gray-600 dark:text-gray-400';
  }, [risultato.isee]);

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      {/* ── Left column: Inputs ── */}
      <div className="space-y-6">
        {/* Redditi */}
        <div className="rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-5">
            {tr("Redditi del nucleo familiare", "Household income")}
          </h2>
          <div className="space-y-4">
            <CampoInput
              lang={lang}
              label={tr("Reddito complessivo del nucleo", "Total household income")}
              value={redditoComplessivo}
              onChange={setRedditoComplessivo}
              min={0}
              max={500_000}
              step={500}
              prefix="€"
              helpText={tr("Somma di tutti i redditi dei componenti del nucleo (da lavoro, pensione, autonomo, ecc.)", "Everyone's income added together (employment, pension, self-employment, etc.)")}
            />
            <CampoInput
              lang={lang}
              label={tr("Canone di affitto annuo", "Annual rent")}
              value={affittoAnnuo}
              onChange={setAffittoAnnuo}
              min={0}
              max={30_000}
              step={100}
              prefix="€"
              helpText={tr("Solo se in locazione. Lasciare a 0 se proprietari.", "Only if you rent. Leave at 0 if you own your home.")}
            />
          </div>
        </div>

        {/* Patrimonio */}
        <div className="rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-5">
            {tr("Patrimonio", "Assets")}
          </h2>
          <div className="space-y-4">
            <CampoInput
              lang={lang}
              label={tr("Patrimonio mobiliare", "Financial assets")}
              value={patrimonioMobiliare}
              onChange={setPatrimonioMobiliare}
              min={0}
              max={5_000_000}
              step={500}
              prefix="€"
              helpText={tr("Conti correnti, depositi, titoli, fondi, azioni, obbligazioni, polizze vita, ecc.", "Current accounts, deposits, securities, funds, shares, bonds, life policies, etc.")}
            />
            <CampoInput
              lang={lang}
              label={tr("Patrimonio immobiliare (valore catastale)", "Property (cadastral value)")}
              value={patrimonioImmobiliare}
              onChange={setPatrimonioImmobiliare}
              min={0}
              max={5_000_000}
              step={1000}
              prefix="€"
              helpText={tr("Valore catastale degli immobili di proprietà del nucleo (per la prima casa, inserire il valore catastale rivalutato)", "Cadastral value of property the household owns (for your main home, use the revalued cadastral value)")}
            />
            <CampoInput
              lang={lang}
              label={tr("Mutuo residuo prima casa", "Mortgage left on your main home")}
              value={mutuoResiduo}
              onChange={setMutuoResiduo}
              min={0}
              max={1_000_000}
              step={1000}
              prefix="€"
              helpText={tr("Debito residuo del mutuo sull'abitazione principale", "What you still owe on the main-home mortgage")}
            />
          </div>
        </div>

        {/* Nucleo familiare */}
        <div className="rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-5">
            {tr("Nucleo familiare", "Household")}
          </h2>
          <div className="space-y-4">
            <CampoInput
              lang={lang}
              label={tr("Componenti del nucleo", "People in the household")}
              value={componentiFamiglia}
              onChange={(v) => setComponentiFamiglia(Math.max(1, Math.round(v)))}
              min={1}
              max={15}
              step={1}
              helpText={tr("Numero totale di persone nel nucleo familiare", "Total number of people in the household")}
            />
            <CampoInput
              lang={lang}
              label={tr("Figli minorenni", "Children under 18")}
              value={figliMinorenni}
              onChange={(v) => setFigliMinorenni(Math.max(0, Math.round(v)))}
              min={0}
              max={10}
              step={1}
            />
            <CampoInput
              lang={lang}
              label={tr("Figli maggiorenni conviventi", "Adult children living at home")}
              value={figliMaggioriConviventi}
              onChange={(v) => setFigliMaggioriConviventi(Math.max(0, Math.round(v)))}
              min={0}
              max={10}
              step={1}
            />
            <CampoInput
              lang={lang}
              label={tr("Componenti con disabilità", "Members with a disability")}
              value={disabili}
              onChange={(v) => setDisabili(Math.max(0, Math.round(v)))}
              min={0}
              max={10}
              step={1}
            />

            {/* Genitore unico toggle */}
            <div className="flex items-center gap-3">
              <button
                type="button"
                role="switch"
                aria-checked={genitoreUnico}
                onClick={() => setGenitoreUnico(!genitoreUnico)}
                className={[
                  'relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors',
                  genitoreUnico ? 'bg-brand' : 'bg-gray-200 dark:bg-gray-700',
                ].join(' ')}
              >
                <span
                  className={[
                    'pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition-transform',
                    genitoreUnico ? 'translate-x-5' : 'translate-x-0',
                  ].join(' ')}
                />
              </button>
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                {tr("Genitore unico (monogenitore)", "Single parent")}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ── Right column: Results ── */}
      <div className="space-y-6">
        {/* ISEE prominente */}
        <div className="rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 shadow-lg shadow-gray-200/50 dark:shadow-black/20 p-6 sm:p-8">
          <p className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
            {tr("ISEE stimato", "Estimated ISEE")}
          </p>
          <p className="text-4xl sm:text-5xl font-bold text-brand tracking-tight leading-tight">
            {formatCurrency(risultato.isee)}
          </p>

          <div className="mt-4">
            <p className={`text-sm font-medium ${fasciaColor}`}>
              {lang === 'en' ? (FASCE_EN[risultato.fasciaISEE] ?? risultato.fasciaISEE) : risultato.fasciaISEE}
            </p>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-4 border-t border-gray-200 dark:border-gray-700 pt-5">
            <div>
              <p className="text-xs text-gray-500 dark:text-gray-400">{tr("ISR (Redditi)", "ISR (income)")}</p>
              <p className="text-lg font-semibold text-gray-900 dark:text-white">
                {formatCurrency(risultato.isr)}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-500 dark:text-gray-400">{tr("ISP (Patrimonio)", "ISP (assets)")}</p>
              <p className="text-lg font-semibold text-gray-900 dark:text-white">
                {formatCurrency(risultato.isp)}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-500 dark:text-gray-400">ISE (ISR + 20% ISP)</p>
              <p className="text-lg font-semibold text-gray-900 dark:text-white">
                {formatCurrency(risultato.ise)}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-500 dark:text-gray-400">{tr("Scala equivalenza", "Equivalence scale")}</p>
              <p className="text-lg font-semibold text-gray-900 dark:text-white">
                {formatNumber(risultato.scalaEquivalenza, 2)}
              </p>
            </div>
          </div>
        </div>

        {/* Dettaglio franchigie e patrimoni */}
        <div className="rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 shadow-sm p-6">
          <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-4">
            {tr("Dettaglio calcolo patrimoniale", "How assets are counted")}
          </h3>
          <div className="space-y-3">
            <Row lang={lang} label={tr("Patrimonio mobiliare dichiarato", "Financial assets declared")} value={patrimonioMobiliare} />
            <Row lang={lang} label={tr("Franchigia mobiliare applicata", "Financial assets allowance")} value={-risultato.franchigiaMobiliare} highlight />
            <Row lang={lang} label={tr("Patrimonio mobiliare netto (ISP)", "Net financial assets (ISP)")} value={risultato.patrimonioMobiliareNetto} bold />
            <div className="border-t border-gray-200 dark:border-gray-700 pt-3" />
            <Row lang={lang} label={tr("Patrimonio immobiliare dichiarato", "Property declared")} value={patrimonioImmobiliare} />
            <Row lang={lang} label={tr("Franchigia prima casa applicata", "Main-home allowance")} value={-risultato.franchigiaImmobiliare} highlight />
            <Row lang={lang} label={tr("Patrimonio immobiliare netto (2/3)", "Net property (2/3)")} value={risultato.patrimonioImmobiliareNetto} bold />
          </div>
        </div>

        {/* Fasce ISEE reference */}
        <div className="rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 shadow-sm p-6">
          <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-4">
            {tr("Fasce ISEE e agevolazioni principali", "ISEE bands and the main benefits")}
          </h3>
          <div className="space-y-2">
            <FasciaRow lang={lang}
              fascia={tr("Fino a 6.000 €", "Up to €6,000")}
              descrizione={tr("Bonus sociali (luce, gas, acqua), carta acquisti", "Social bonuses (electricity, gas, water), carta acquisti")}
              attiva={risultato.isee <= 6_000}
            />
            <FasciaRow lang={lang}
              fascia={tr("Fino a 9.530 €", "Up to €9,530")}
              descrizione={tr("Sussidi sociali, contributi affitto", "Social benefits, help with rent")}
              attiva={risultato.isee > 6_000 && risultato.isee <= 9_530}
            />
            <FasciaRow lang={lang}
              fascia={tr("Fino a 15.000 €", "Up to €15,000")}
              descrizione={tr("Agevolazioni universitarie massime, bonus vari", "Largest university fee reductions, various bonuses")}
              attiva={risultato.isee > 9_530 && risultato.isee <= 15_000}
            />
            <FasciaRow lang={lang}
              fascia={tr("Fino a 20.000 €", "Up to €20,000")}
              descrizione={tr("Agevolazioni universitarie parziali, bandi regionali", "Partial university fee reductions, regional grants")}
              attiva={risultato.isee > 15_000 && risultato.isee <= 20_000}
            />
            <FasciaRow lang={lang}
              fascia={tr("Fino a 40.000 €", "Up to €40,000")}
              descrizione={tr("Fondo Garanzia Prima Casa under 36", "Fondo Garanzia Prima Casa for under-36s")}
              attiva={risultato.isee > 20_000 && risultato.isee <= 40_000}
            />
            <FasciaRow lang={lang}
              fascia={tr("Oltre 40.000 €", "Over €40,000")}
              descrizione={tr("Nessuna agevolazione ISEE", "No ISEE benefits")}
              attiva={risultato.isee > 40_000}
            />
          </div>
        </div>

        {/* Disclaimer */}
        <div className="rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-900/20 p-4">
          <p className="text-sm text-amber-800 dark:text-amber-300">
            {lang === 'en' ? (
              <><strong>Note:</strong> this is a simplified estimate for guidance. The official ISEE needs a DSU (Dichiarazione Sostitutiva Unica) filed through a CAF, a patronato or directly on the INPS portal. The real figure can differ because of annuities, welfare payments, assets abroad and other factors this simulation leaves out.</>
            ) : (
              <><strong>Nota:</strong> Questo è un calcolo semplificato a scopo informativo.
            L'ISEE ufficiale richiede la DSU (Dichiarazione Sostitutiva Unica) presentata
            tramite CAF, patronato o direttamente sul portale INPS. Il valore effettivo
            può differire per la presenza di rendite, trattamenti assistenziali, patrimoni
            all'estero e altre variabili non considerate in questa simulazione.</>
            )}
          </p>
        </div>
      </div>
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
}: {
  lang?: Lang;
  label: string;
  value: number;
  bold?: boolean;
  highlight?: boolean;
}) {
  return (
    <div className="flex items-center justify-between">
      <span
        className={[
          'text-sm',
          bold
            ? 'font-semibold text-gray-900 dark:text-white'
            : 'text-gray-600 dark:text-gray-400',
        ].join(' ')}
      >
        {label}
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

function FasciaRow({
  lang = 'it',
  fascia,
  descrizione,
  attiva,
}: {
  lang?: Lang;
  fascia: string;
  descrizione: string;
  attiva: boolean;
}) {
  return (
    <div
      className={[
        'flex items-start gap-3 rounded-lg px-3 py-2 text-sm transition-colors',
        attiva
          ? 'bg-brand/10 dark:bg-brand/20 ring-1 ring-brand/30'
          : 'bg-gray-50 dark:bg-gray-800/50',
      ].join(' ')}
    >
      <div className="flex-1">
        <p
          className={[
            'font-medium',
            attiva
              ? 'text-brand'
              : 'text-gray-700 dark:text-gray-300',
          ].join(' ')}
        >
          {fascia}
          {attiva && (
            <span className="ml-2 inline-flex items-center rounded-full bg-brand/20 px-2 py-0.5 text-xs font-medium text-brand">
              {lang === 'en' ? 'Your band' : 'La tua fascia'}
            </span>
          )}
        </p>
        <p className="text-gray-500 dark:text-gray-400 text-xs mt-0.5">
          {descrizione}
        </p>
      </div>
    </div>
  );
}
