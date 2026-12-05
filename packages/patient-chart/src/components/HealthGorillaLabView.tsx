import { useState } from "react";
import { PATIENT, analyteFlag, healthGorillaLab, type LabAnalyte } from "../data/chart";
import PdfViewer from "./pdf/PdfViewer";

function DetailRow({ label, value, emphasize = false }: { label: string; value: string; emphasize?: boolean }) {
  return (
    <div className="grid grid-cols-[minmax(108px,38%)_minmax(0,1fr)] items-baseline gap-x-3">
      <dt className="font-body text-[13px] leading-5 text-[#666666]">{label}</dt>
      <dd
        className={`min-w-0 break-words font-body text-[13px] leading-5 ${
          emphasize ? "text-[#1132ee]" : "text-[#1a1a1a]"
        }`}
      >
        {value}
      </dd>
    </div>
  );
}

function AnalyteCard({ analyte }: { analyte: LabAnalyte }) {
  const abnormal = analyteFlag(analyte) !== null;
  const span = Math.max(analyte.high - analyte.low, 0.1);
  const pad = span * 0.22;
  let min = analyte.low - pad;
  let max = analyte.high + pad;
  if (analyte.value < min) min = analyte.value - span * 0.08;
  if (analyte.value > max) max = analyte.value + span * 0.08;
  const scale = max - min || 1;
  const percent = (value: number) => ((value - min) / scale) * 100;
  const greenLeft = percent(analyte.low);
  const greenWidth = percent(analyte.high) - greenLeft;
  const marker = percent(analyte.value);

  return (
    <article className="flex min-w-0 flex-col gap-2 rounded-lg border border-[#e6e6e6] bg-white p-3">
      <div className="flex flex-wrap items-center gap-1.5">
        <h4 className="font-body text-[12px] font-semibold uppercase leading-4 tracking-wide text-[#1a1a1a]">
          {analyte.name}
        </h4>
        <span className="rounded-full bg-[#e8f6ee] px-2 py-0.5 font-body text-[11px] leading-4 text-[#1d7a45]">Final</span>
        {abnormal && (
          <span className="rounded-full bg-[#fdecee] px-2 py-0.5 font-body text-[11px] leading-4 text-[#c2374a]">
            Abnormal
          </span>
        )}
      </div>
      <p className="font-body text-[11px] leading-4 text-[#888888]">Units: {analyte.unit}</p>
      <div className="relative mt-5 h-6">
        <div className="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-[#f3a3a8]" />
        <div
          className="absolute top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-[#7dcea0]"
          style={{ left: `${greenLeft}%`, width: `${greenWidth}%` }}
        />
        <span
          className={`absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full px-2 py-0.5 font-body text-[12px] font-semibold leading-4 ${
            abnormal ? "bg-[#fdecee] text-[#c2374a]" : "bg-[#e8f6ee] text-[#1d7a45]"
          }`}
          style={{ left: `${marker}%` }}
        >
          {analyte.value}
        </span>
      </div>
      <div className="relative h-4 font-body text-[11px] leading-4 text-[#888888]">
        <span className="absolute -translate-x-1/2" style={{ left: `${greenLeft}%` }}>
          {analyte.low}
        </span>
        <span className="absolute -translate-x-1/2" style={{ left: `${greenLeft + greenWidth}%` }}>
          {analyte.high}
        </span>
      </div>
    </article>
  );
}

function DocumentRow({ label, fileName }: { label: string; fileName: string }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="flex w-full min-w-0 flex-col gap-1.5">
      <span className="font-body text-[12px] leading-4 text-[#666666]">{label}</span>
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-expanded={open}
        className="flex w-full min-w-0 items-center justify-between gap-3 rounded-md border border-[#e6e6e6] bg-white px-3 py-2 text-left hover:bg-[#f7f7f7]"
      >
        <span className="min-w-0 truncate font-body text-[13px] leading-5 text-[#1a1a1a]">{fileName}</span>
        <span className="shrink-0 font-body text-[12px] leading-4 text-[#1132ee]">{open ? "Hide" : "View"}</span>
      </button>
      {open && <PdfViewer fileName={fileName} />}
    </div>
  );
}

export default function HealthGorillaLabView({ title }: { title: string }) {
  const lab = healthGorillaLab(title);

  if (!lab) return null;

  return (
    <div className="mt-3 flex w-full min-w-0 flex-col gap-4 rounded-lg border border-[#e6e6e6] bg-[#f7f7f7] p-3">
      <section className="flex flex-col gap-2">
        <h3 className="font-body text-[13px] font-semibold leading-5 text-[#1a1a1a]">Order Details</h3>
        <dl className="flex flex-col gap-1.5">
          <DetailRow label="Patient Name" value={PATIENT.name} emphasize />
          <DetailRow label="Labs Ordered" value={lab.labsOrdered} />
          <DetailRow label="Ordering Provider" value={lab.orderingProvider} />
          <DetailRow label="Performing Lab" value={lab.performingLab} />
          <DetailRow label="Facility Name" value={lab.facility} />
          <DetailRow label="Priority" value={lab.priority} />
          <DetailRow label="Billed To" value={lab.billedTo} />
          <DetailRow label="Specimen Collected" value={lab.specimenCollected} />
          <DetailRow label="Created" value={lab.created} />
          <DetailRow label="Last Updated" value={lab.updated} />
        </dl>
      </section>

      <section className="flex flex-col gap-2 border-t border-[#e6e6e6] pt-3">
        <h3 className="font-body text-[13px] font-semibold leading-5 text-[#1a1a1a]">Results</h3>
        {lab.analytes.length > 0 ? (
          <div className="rounded-lg border border-[#e6e6e6] bg-white p-3">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <h4 className="min-w-0 font-body text-[13px] font-semibold leading-5 text-[#1a1a1a]">{lab.panelName}</h4>
              <span className="rounded-full bg-[#e8f6ee] px-2 py-0.5 font-body text-[11px] leading-4 text-[#1d7a45]">Final</span>
            </div>
            <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-2">
              {lab.analytes.map((analyte) => (
                <AnalyteCard key={analyte.name} analyte={analyte} />
              ))}
            </div>
          </div>
        ) : (
          <p className="font-body text-[13px] leading-5 text-[#666666]">
            {lab.status === "Cancelled"
              ? "This order was cancelled before results were reported."
              : "Results are not back yet."}
          </p>
        )}
      </section>

      <section className="flex flex-col gap-3 rounded-lg border border-[#e6e6e6] bg-white p-3">
        <h3 className="font-body text-[13px] font-semibold leading-5 text-[#1a1a1a]">Documents</h3>
        <DocumentRow label="Request Group" fileName={lab.requestFile} />
        {lab.reportFile && <DocumentRow label="Diagnostic Report" fileName={lab.reportFile} />}
      </section>
    </div>
  );
}
