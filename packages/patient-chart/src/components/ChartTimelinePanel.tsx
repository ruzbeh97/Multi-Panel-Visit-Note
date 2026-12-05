import { useLayoutEffect, useRef, useState } from "react";
import Icon from "./Icon";
import { CloseRightPanelButton, PanelSearchField, StickyPanelHeader } from "./chartPanelUi";
import HealthGorillaLabView from "./HealthGorillaLabView";
import PdfViewer from "./pdf/PdfViewer";
import { visitNoteFileName } from "./pdf/AttachmentDocument";
import { timelineDocKey } from "./pdf/AttachmentDocument";
import CareNoteDialog, { initialCareNoteSession, type CareNoteSession } from "./CareNoteDialog";
import {
  CARE_NOTES,
  ENCOUNTERS,
  healthGorillaLab,
  OUTSIDE_VISIT_ACTIVITY,
  VISIT_NOTE_OPTIONS,
  type CareNote,
  type Encounter,
  type EncounterItem,
  type OutsideVisitActivity,
} from "../data/chart";

const ROW_ICONS = {
  attachment: { icon: "attach_file", color: "text-[#1a1a1a]" },
  medication: { icon: "pill", color: "text-[#2fd0c0]" },
  order: { icon: "science", color: "text-[#479e4c]" },
} as const;

const VISIT_NOTE_IDS = new Set(VISIT_NOTE_OPTIONS.map((note) => note.id));

function itemKey(item: EncounterItem) {
  return `${item.type}-${item.title}-${item.date}`;
}

function documentFor(item: EncounterItem) {
  return item.type === "attachment" ? item.file : timelineDocKey(item);
}

function fileNameFor(item: EncounterItem) {
  if (item.type === "attachment") return item.file;
  const slug = item.title.replace(/[^a-z0-9]+/gi, "_").replace(/^_+|_+$/g, "");
  const stamp = item.date.replaceAll("/", "");
  return `${slug}_${item.type === "order" ? "Requisition" : "Prescription"}_${stamp}.pdf`;
}

function timestampFor(item: EncounterItem, source: { time: string }) {
  const time = "time" in item && item.time ? item.time : source.time;
  return time.toLowerCase().replace(/\s+/g, "");
}

function visitSearchText(visit: Encounter) {
  return [visit.caseName, visit.title, visit.date, visit.time, visit.visitType, visit.provider]
    .join(" ")
    .toLowerCase();
}

function itemSearchText(item: EncounterItem, visit: Encounter) {
  return `${item.title} ${fileNameFor(item)} ${timestampFor(item, visit)} ${item.date} ${visit.provider}`.toLowerCase();
}

function outsideSearchText(entry: OutsideVisitActivity) {
  return `${entry.item.title} ${fileNameFor(entry.item)} ${entry.provider} ${entry.item.date} ${entry.item.type} other activity`.toLowerCase();
}

function careNoteSearchText(note: CareNote) {
  return `care note ${note.subject} ${note.body} ${note.provider} ${note.assignee} ${note.date}`.toLowerCase();
}

function otherActivityId(date: string) {
  return `other-activity-${date}`;
}

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function formatSpelledDate(dateStr: string) {
  const parts = dateStr.split("/");
  if (parts.length === 3) {
    const month = parseInt(parts[0], 10);
    const day = parseInt(parts[1], 10);
    const year = parseInt(parts[2], 10);
    if (month >= 1 && month <= 12 && !isNaN(day) && !isNaN(year)) {
      return `${MONTH_NAMES[month - 1]} ${day}, ${year}`;
    }
  }
  return dateStr;
}

function ItemRow({ item, source }: { item: EncounterItem; source: { provider: string; time: string } }) {
  const [open, setOpen] = useState(false);
  const meta = ROW_ICONS[item.type];
  const lab = item.type === "order" ? healthGorillaLab(item.title) : undefined;
  const file = lab?.reportFile ?? lab?.requestFile ?? fileNameFor(item);

  return (
    <div className="flex w-full items-stretch">
      <div className="flex w-5 shrink-0 flex-col items-center">
        <span className="flex size-5 shrink-0 items-center justify-center">
          <Icon name={meta.icon} size={16} className={meta.color} />
        </span>
        <span aria-hidden className="mt-1.5 w-px flex-1 bg-[#e6e6e6]" />
      </div>

      <div className="ml-2 flex min-w-0 flex-1 flex-col items-start pb-4">
        <span className="w-full truncate font-body text-[16px] font-medium leading-[24px] text-[#1a1a1a]">
          {item.title}
        </span>

        <div
          className={`mt-0.5 flex h-9 w-full items-center gap-2 rounded-lg border px-1 ${
            open ? "border-[#1132ee] bg-[rgba(17,50,238,0.04)]" : "border-[#e6e6e6] bg-white"
          }`}
        >
          <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-[rgba(17,50,238,0.08)]">
            <Icon name="attach_file" size={18} className="text-[#1132ee]" />
          </span>
          <span className="min-w-0 flex-1 truncate font-body text-[14px] leading-[21px] text-[#454545]">{file}</span>
          <button
            type="button"
            onClick={() => setOpen((current) => !current)}
            aria-expanded={open}
            aria-label={lab ? `${open ? "Hide" : "View"} ${item.title} results` : `${open ? "Hide" : "View"} ${file}`}
            className={`flex size-7 shrink-0 items-center justify-center rounded-full ${
              open ? "bg-[rgba(17,50,238,0.08)]" : "hover:bg-black/5"
            }`}
          >
            <Icon name="visibility" size={20} className={open ? "text-[#1132ee]" : "text-[#666666]"} />
          </button>
        </div>

        <span className="mt-1 w-full truncate font-body text-[12px] leading-[17px] text-[#666666]">
          {source.provider} • {timestampFor(item, source)}, {item.date}
        </span>

        {open && (lab ? <HealthGorillaLabView title={item.title} /> : <PdfViewer fileName={documentFor(item)} />)}
      </div>
    </div>
  );
}

function VisitNoteRow({ visit }: { visit: Encounter }) {
  const [open, setOpen] = useState(false);
  const time = visit.time.toLowerCase().replace(/\s+/g, "");
  const file = visitNoteFileName(visit);

  return (
    <div className="flex w-full items-stretch">
      <div className="flex w-5 shrink-0 flex-col items-center">
        <span className="flex size-5 shrink-0 items-center justify-center">
          <Icon name="note_alt" size={16} className="text-[#333]" />
        </span>
        <span aria-hidden className="mt-1.5 w-px flex-1 bg-[#e6e6e6]" />
      </div>

      <div className="ml-2 flex min-w-0 flex-1 flex-col items-start pb-4">
        <span className="w-full truncate font-body text-[16px] font-medium leading-[24px] text-[#1a1a1a]">
          Visit note
        </span>

        <div
          className={`mt-0.5 flex h-9 w-full items-center gap-2 rounded-lg border px-1 ${
            open ? "border-[#1132ee] bg-[rgba(17,50,238,0.04)]" : "border-[#e6e6e6] bg-white"
          }`}
        >
          <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-[rgba(17,50,238,0.08)]">
            <Icon name="attach_file" size={18} className="text-[#1132ee]" />
          </span>
          <span className="min-w-0 flex-1 truncate font-body text-[14px] leading-[21px] text-[#454545]">{file}</span>
          <button
            type="button"
            onClick={() => setOpen((current) => !current)}
            aria-expanded={open}
            aria-label={`${open ? "Hide" : "View"} ${file}`}
            className={`flex size-7 shrink-0 items-center justify-center rounded-full ${
              open ? "bg-[rgba(17,50,238,0.08)]" : "hover:bg-black/5"
            }`}
          >
            <Icon name="visibility" size={20} className={open ? "text-[#1132ee]" : "text-[#666666]"} />
          </button>
        </div>

        <span className="mt-1 w-full truncate font-body text-[12px] leading-[17px] text-[#666666]">
          {visit.provider} • {time}, {visit.date}
        </span>

        {open && <PdfViewer fileName={file} />}
      </div>
    </div>
  );
}

const APPOINTMENT_NOTES: Record<string, string> = {
  "acl-followup-14wk":
    "Gait is steady without a brace. Cleared to start a supervised return-to-run program and return for functional sport testing.",
  "acl-followup-12wk":
    "Extension is full and swelling is minimal. Discontinued the hinged brace and advanced the home strengthening program.",
  "acl-followup-6wk":
    "Incision is healed. Radiographs show expected post-operative alignment, and range of motion continues to improve.",
  "acl-followup-2wk":
    "Sutures removed. Brace unlocked to 0–90 degrees and the patient was cleared for desk work with crutches as needed.",
  "acl-wound-check":
    "Portal sites are clean and dry. Activity remains limited to the written restrictions, with the motion unit continued at home.",
  "acl-reconstruction":
    "Right ACL reconstruction completed without complication. Pain controlled and the post-operative protocol was reviewed before discharge.",
  "acl-pre-op":
    "Pre-operative exam and labs reviewed. Knee brace fitted and surgical instructions given for the upcoming reconstruction.",
  "acl-surgical-consult":
    "MRI confirms an ACL tear. Surgical reconstruction was recommended and consent was completed.",
  "acl-injury-visit":
    "Acute right knee injury after a pivot. X-ray without fracture; immobilizer applied and MRI ordered.",
  "elbow-discharge":
    "Lateral elbow pain has resolved with grip and daily activity. Discharged from the elbow episode of care.",
  "elbow-injection-followup":
    "Pain with resisted wrist extension is improved since the injection. Home stretches continued.",
  "elbow-injection":
    "Corticosteroid injection given at the lateral epicondyle. Rest and ice reviewed for the first 48 hours.",
  "elbow-new-patient":
    "New lateral elbow pain with gripping. X-ray unremarkable; counterforce brace and anti-inflammatory plan started.",
};

function TimelineItemBlock({
  visit,
  items,
  showVisitNote,
  open,
  onToggle,
  onOpenVisitNote,
}: {
  visit: Encounter;
  items: EncounterItem[];
  showVisitNote: boolean;
  open: boolean;
  onToggle: () => void;
  onOpenVisitNote?: (noteId: string) => void;
}) {
  return (
    <div className="flex w-full min-w-0 flex-col items-start">
      <div className="flex w-full flex-col items-start rounded-lg pb-2 hover:bg-[#f7f7f7]">
        <div className="flex w-full min-w-0 items-center gap-1">
          <button
            type="button"
            onClick={onToggle}
            aria-expanded={open}
            className="flex min-w-0 items-baseline gap-2 text-left font-body text-[16px] leading-[24px]"
          >
            <span className="shrink-0 whitespace-nowrap font-medium text-[#1a1a1a]">{visit.caseName}</span>
            <span className="min-w-0 truncate text-[#666666]">{visit.visitType}</span>
          </button>
          {showVisitNote && (
            <button
              type="button"
              onClick={() => onOpenVisitNote?.(visit.id)}
              aria-label={`Go to visit note from ${visit.date}: ${visit.title}`}
              className="flex size-6 shrink-0 items-center justify-center rounded-md hover:bg-black/5"
            >
              <Icon name="arrow_outward" size={16} className="text-[#666666]" />
            </button>
          )}
          <button
            type="button"
            onClick={onToggle}
            aria-label={open ? `Collapse ${visit.title}` : `Expand ${visit.title}`}
            className="ml-auto flex size-6 shrink-0 items-center justify-center rounded-md hover:bg-black/5"
          >
            <Icon
              name={open ? "expand_less" : "expand_more"}
              size={20}
              className="shrink-0 text-[#666666]"
            />
          </button>
        </div>
        <button
          type="button"
          onClick={onToggle}
          className="w-full truncate text-left font-body text-[12px] leading-[17px] text-[#666666]"
        >
          {visit.date} | {visit.time}
        </button>
      </div>

      {open && (
        <div className="flex w-full flex-col items-start">
          <p className="w-full pb-3 font-body text-[13px] leading-[18px] text-[#454545]">
            <span className="font-medium text-[#1a1a1a]">Appointment Note: </span>
            {APPOINTMENT_NOTES[visit.id] ??
              `${visit.title} completed. Findings and the plan were reviewed with the patient.`}
          </p>
          {showVisitNote && <VisitNoteRow visit={visit} />}
          {items.map((item) => (
            <ItemRow key={itemKey(item)} item={item} source={visit} />
          ))}
        </div>
      )}
    </div>
  );
}

function CareNoteRow({
  note,
  session,
  onChange,
}: {
  note: CareNote;
  session: CareNoteSession;
  onChange: (session: CareNoteSession) => void;
}) {
  const [open, setOpen] = useState(false);
  const time = note.time.toLowerCase().replace(/\s+/g, "");

  return (
    <div className="flex w-full items-stretch">
      <div className="flex w-5 shrink-0 flex-col items-center">
        <span className="flex size-5 shrink-0 items-center justify-center">
          <Icon name="edit_note" size={16} className="text-[#7a5af8]" />
        </span>
        <span aria-hidden className="mt-1.5 w-px flex-1 bg-[#e6e6e6]" />
      </div>

      <div className="ml-2 flex min-w-0 flex-1 flex-col items-start pb-4">
        <span className="w-full truncate font-body text-[16px] font-medium leading-[24px] text-[#1a1a1a]">
          Care note
        </span>
        <div
          className={`mt-0.5 flex h-9 w-full items-center gap-2 rounded-lg border px-1 ${
            open ? "border-[#7a5af8] bg-[rgba(122,90,248,0.06)]" : "border-[#e6e6e6] bg-white"
          }`}
        >
          <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-[rgba(122,90,248,0.1)]">
            <Icon name="edit_note" size={18} className="text-[#7a5af8]" />
          </span>
          <span className="min-w-0 flex-1 truncate font-body text-[14px] leading-[21px] text-[#454545]">
            {note.subject}
          </span>
          <button
            type="button"
            onClick={() => setOpen((current) => !current)}
            aria-expanded={open}
            aria-label={`${open ? "Hide" : "View"} care note: ${note.subject}`}
            className={`flex size-7 shrink-0 items-center justify-center rounded-full ${
              open ? "bg-[rgba(122,90,248,0.12)]" : "hover:bg-black/5"
            }`}
          >
            <Icon name="visibility" size={20} className={open ? "text-[#7a5af8]" : "text-[#666666]"} />
          </button>
        </div>
        <span className="mt-1 w-full truncate font-body text-[12px] leading-[17px] text-[#666666]">
          {note.provider} • {time}, {note.date}
        </span>
        {open && <CareNoteDialog session={session} onChange={onChange} />}
      </div>
    </div>
  );
}

function OtherActivityBlock({
  date,
  entries,
  notes,
  open,
  onToggle,
  sessions,
  onSessionChange,
}: {
  date: string;
  entries: OutsideVisitActivity[];
  notes: CareNote[];
  open: boolean;
  onToggle: () => void;
  sessions: Record<string, CareNoteSession>;
  onSessionChange: (id: string, session: CareNoteSession) => void;
}) {
  return (
    <div className="flex w-full min-w-0 flex-col items-start">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="flex w-full items-center gap-2 rounded-lg pb-2 text-left hover:bg-[#f7f7f7]"
      >
        <span className="min-w-0 flex-1 truncate font-body text-[16px] font-medium leading-[24px] text-[#1a1a1a]">
          {formatSpelledDate(date)}
        </span>
        <Icon
          name={open ? "expand_less" : "expand_more"}
          size={20}
          className="shrink-0 text-[#666666]"
        />
      </button>

      {open && (
        <div className="flex w-full flex-col items-start">
          {entries.map((entry) => (
            <ItemRow key={itemKey(entry.item)} item={entry.item} source={entry} />
          ))}
          {notes.map((note) => (
            <CareNoteRow
              key={note.id}
              note={note}
              session={sessions[note.id] ?? initialCareNoteSession(note)}
              onChange={(session) => onSessionChange(note.id, session)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function groupOutsideActivity(entries: OutsideVisitActivity[], notes: CareNote[]) {
  const groups: { date: string; entries: OutsideVisitActivity[]; notes: CareNote[] }[] = [];
  function bucket(date: string) {
    const existing = groups.find((group) => group.date === date);
    if (existing) return existing;
    const created = { date, entries: [], notes: [] };
    groups.push(created);
    return created;
  }
  for (const entry of entries) bucket(entry.item.date).entries.push(entry);
  for (const note of notes) bucket(note.date).notes.push(note);
  return groups;
}

export default function ChartTimelinePanel({
  onClose,
  onOpenVisitNote,
  initialScrollTop = null,
}: {
  onClose: () => void;
  onOpenVisitNote?: (noteId: string, scrollTop: number) => void;
  initialScrollTop?: number | null;
}) {
  const asideRef = useRef<HTMLElement>(null);
  const [collapsedIds, setCollapsedIds] = useState<Set<string>>(() => new Set());
  const [query, setQuery] = useState("");
  const [careNoteSessions, setCareNoteSessions] = useState<Record<string, CareNoteSession>>({});

  useLayoutEffect(() => {
    const aside = asideRef.current;
    if (!aside || initialScrollTop == null) return;
    aside.scrollTop = initialScrollTop;
  }, [initialScrollTop]);

  function openVisitNote(noteId: string) {
    onOpenVisitNote?.(noteId, asideRef.current?.scrollTop ?? 0);
  }

  const search = query.trim().toLowerCase();
  const visits = ENCOUNTERS.map((visit) => {
    const visitMatches = search ? visitSearchText(visit).includes(search) : true;
    const hasVisitNote = VISIT_NOTE_IDS.has(visit.id);
    const noteMatches = search
      ? `visit note ${visit.title} ${visit.provider} ${visit.date}`.toLowerCase().includes(search)
      : false;
    const items = visit.items.filter((item) =>
      search ? visitMatches || itemSearchText(item, visit).includes(search) : true,
    );
    const showVisitNote = hasVisitNote && (!search || visitMatches || noteMatches);
    return { visit, items, visitMatches, showVisitNote };
  }).filter((group) => (search ? group.visitMatches || group.items.length > 0 || group.showVisitNote : true));

  const otherEntries = OUTSIDE_VISIT_ACTIVITY.filter((entry) =>
    search ? outsideSearchText(entry).includes(search) : true,
  );
  const careNotes = CARE_NOTES.filter((note) => (search ? careNoteSearchText(note).includes(search) : true));
  const otherGroups = groupOutsideActivity(otherEntries, careNotes);
  const sectionIds = [
    ...otherGroups.map((group) => otherActivityId(group.date)),
    ...visits.map(({ visit }) => visit.id),
  ];
  const allCollapsed = sectionIds.length > 0 && sectionIds.every((id) => collapsedIds.has(id));

  function toggleAll() {
    setCollapsedIds(allCollapsed ? new Set() : new Set(sectionIds));
  }

  function toggleVisit(id: string) {
    setCollapsedIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <aside
      ref={asideRef}
      className="scrollbar-thin sticky top-0 flex h-full w-full min-w-0 flex-col overflow-y-auto border-l border-[#e6e6e6] bg-white"
    >
      <StickyPanelHeader>
        <div className="flex w-full items-center justify-between">
          <h2 className="font-body text-[16px] font-medium leading-[24px] text-[#1a1a1a]">Care Timeline</h2>
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={toggleAll}
              aria-pressed={allCollapsed}
              className={`flex size-7 shrink-0 items-center justify-center rounded-md ${allCollapsed ? "bg-[rgba(17,50,238,0.08)]" : "hover:bg-black/5"}`}
              aria-label={allCollapsed ? "Expand every timeline section" : "Collapse every timeline section"}
            >
              <Icon
                name={allCollapsed ? "expand_content" : "collapse_content"}
                size={20}
                className={allCollapsed ? "text-[#1132ee]" : "text-[#1a1a1a]"}
              />
            </button>
            <CloseRightPanelButton onClose={onClose} />
          </div>
        </div>

        <div className="flex w-full items-center gap-1.5 pb-3 pt-4">
          <PanelSearchField value={query} onChange={setQuery} ariaLabel="Search timeline" />
        </div>
      </StickyPanelHeader>

      <div className="flex w-full flex-col items-start gap-4 px-4 pb-10">
        {visits.length === 0 && otherGroups.length === 0 ? (
          <p className="w-full py-8 text-center font-body text-[14px] leading-[22px] text-[#666666]">
            No timeline items match the current search.
          </p>
        ) : (
          <>
            {otherGroups.map((group) => (
              <OtherActivityBlock
                key={group.date}
                date={group.date}
                entries={group.entries}
                notes={group.notes}
                open={!collapsedIds.has(otherActivityId(group.date))}
                onToggle={() => toggleVisit(otherActivityId(group.date))}
                sessions={careNoteSessions}
                onSessionChange={(id, session) =>
                  setCareNoteSessions((current) => ({ ...current, [id]: session }))
                }
              />
            ))}
            {visits.map(({ visit, items, showVisitNote }) => (
              <TimelineItemBlock
                key={visit.id}
                visit={visit}
                items={items}
                showVisitNote={showVisitNote}
                open={!collapsedIds.has(visit.id)}
                onToggle={() => toggleVisit(visit.id)}
                onOpenVisitNote={openVisitNote}
              />
            ))}
          </>
        )}
      </div>
    </aside>
  );
}
