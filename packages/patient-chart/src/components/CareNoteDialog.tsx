import { useRef, useState } from "react";
import Icon from "./Icon";
import { CASE, PRIOR_CASE, PROVIDER, type CareNote } from "../data/chart";

const CASES = [CASE.name, PRIOR_CASE.name];
const ATTACHMENTS = [
  "PT_Progress_Note_Northside_08062026.pdf",
  "Patient_Knee_Photos_08142026.pdf",
  "Plan_of_Care_08102026.pdf",
];
const SOURCES = ["Patient", "Phone", "Fax", "Portal"];
const USERS = [PROVIDER.short, "Dana Whitfield PA-C", "Alicia Nunez"];
const GROUPS = ["Front Desk", "Clinical Team", "Billing"];
const PRIORITIES = ["No Priority", "Low", "Normal", "High"];

type ActivityEntry = {
  id: string;
  kind: "note" | "assignment";
  author: string;
  at: string;
  text: string;
  assignee?: string;
};

export type CareNoteSession = {
  subject: string;
  caseName: string;
  attachment: string;
  source: string;
  assigneeKind: "user" | "group";
  assignee: string;
  priority: string;
  closed: boolean;
  activity: ActivityEntry[];
};

export function initialCareNoteSession(note: CareNote): CareNoteSession {
  return {
    subject: note.subject,
    caseName: note.caseName,
    attachment: "",
    source: "Phone",
    assigneeKind: "user",
    assignee: note.assignee,
    priority: "No Priority",
    closed: false,
    activity: [
      {
        id: `${note.id}-note`,
        kind: "note",
        author: note.author,
        at: note.addedAt,
        text: note.body,
      },
      {
        id: `${note.id}-assign`,
        kind: "assignment",
        author: note.author,
        at: note.addedAt,
        text: "",
        assignee: note.assignee,
      },
    ],
  };
}

function formatNow() {
  return new Date().toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function FieldLabel({ label, hint }: { label: string; hint?: string }) {
  return (
    <div className="flex flex-col">
      <span className="font-body text-[13px] leading-[18px] text-[#1a1a1a]">{label}</span>
      {hint ? <span className="font-body text-[11px] leading-[15px] text-[#888888]">{hint}</span> : null}
    </div>
  );
}

function SelectField({
  label,
  value,
  onChange,
  options,
  placeholder,
  disabled,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: string[];
  placeholder: string;
  disabled?: boolean;
}) {
  return (
    <select
      aria-label={label}
      value={value}
      disabled={disabled}
      onChange={(event) => onChange(event.target.value)}
      className="h-9 w-full appearance-none rounded-md border border-[#e6e6e6] bg-white bg-[length:16px_16px] bg-[position:right_12px_center] bg-no-repeat pl-2 pr-9 font-body text-[13px] text-[#1a1a1a] outline-none focus:border-[#1132ee] disabled:bg-[#f7f7f7]"
      style={{
        backgroundImage:
          "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%23666666' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")",
      }}
    >
      <option value="">{placeholder}</option>
      {options.map((option) => (
        <option key={option} value={option}>
          {option}
        </option>
      ))}
    </select>
  );
}

const TOOLS = [
  { icon: "format_bold", command: "bold", label: "Bold" },
  { icon: "format_italic", command: "italic", label: "Italic" },
  { icon: "format_underlined", command: "underline", label: "Underline" },
  { icon: "format_strikethrough", command: "strikeThrough", label: "Strikethrough" },
  { icon: "format_list_bulleted", command: "insertUnorderedList", label: "Bulleted list" },
  { icon: "format_list_numbered", command: "insertOrderedList", label: "Numbered list" },
] as const;

export default function CareNoteDialog({
  session,
  onChange,
}: {
  session: CareNoteSession;
  onChange: (session: CareNoteSession) => void;
}) {
  const editorRef = useRef<HTMLDivElement>(null);
  const [draftEmpty, setDraftEmpty] = useState(true);

  function patch(next: Partial<CareNoteSession>) {
    onChange({ ...session, ...next });
  }

  function format(command: string) {
    editorRef.current?.focus();
    document.execCommand(command);
  }

  function insertSlash() {
    editorRef.current?.focus();
    document.execCommand("insertText", false, "/");
    setDraftEmpty(false);
  }

  function updateNote() {
    const editor = editorRef.current;
    const text = editor?.innerText.trim() ?? "";
    if (!text || session.closed) return;
    const at = formatNow();
    const activity = [
      ...session.activity,
      {
        id: `note-${Date.now()}`,
        kind: "note" as const,
        author: PROVIDER.short,
        at,
        text: editor?.innerHTML ?? text,
      },
    ];
    if (session.assignee) {
      activity.push({
        id: `assign-${Date.now()}`,
        kind: "assignment" as const,
        author: PROVIDER.short,
        at,
        text: "",
        assignee: session.assignee,
      });
    }
    if (editor) editor.innerHTML = "";
    setDraftEmpty(true);
    onChange({ ...session, activity });
  }

  function closeNote() {
    onChange({ ...session, closed: true });
  }

  return (
    <div className="mt-2 flex w-full flex-col gap-4 rounded-lg border border-[#e6e6e6] bg-[#f7f7f7] px-3 py-3">
          <label className="flex flex-col gap-1">
            <FieldLabel label="Subject" />
            <input
              value={session.subject}
              disabled={session.closed}
              onChange={(event) => patch({ subject: event.target.value })}
              className="h-9 w-full rounded-md border border-[#e6e6e6] bg-white px-3 font-body text-[13px] text-[#1a1a1a] outline-none focus:border-[#1132ee] disabled:bg-[#f3f3f3]"
            />
          </label>

          <div className="flex flex-col gap-1">
            <FieldLabel label="Case (optional)" />
            <div className="min-w-0 flex-1">
              <SelectField
                label="Case"
                value={session.caseName}
                onChange={(caseName) => patch({ caseName })}
                options={CASES}
                placeholder="Select a case"
                disabled={session.closed}
              />
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <FieldLabel label="Attachment (optional)" />
            <div className="min-w-0 flex-1">
              <SelectField
                label="Attachment"
                value={session.attachment}
                onChange={(attachment) => patch({ attachment })}
                options={ATTACHMENTS}
                placeholder="Select attachment"
                disabled={session.closed}
              />
            </div>
          </div>

          <div className="flex flex-col gap-1 border-b border-[#e6e6e6] pb-4">
            <FieldLabel label="Source (optional)" hint="Who provided the information for this note?" />
            <div className="min-w-0 flex-1">
              <SelectField
                label="Source"
                value={session.source}
                onChange={(source) => patch({ source })}
                options={SOURCES}
                placeholder="Select source"
                disabled={session.closed}
              />
            </div>
          </div>

          <section className="flex flex-col gap-3">
            <h3 className="font-body text-[14px] font-medium text-[#1a1a1a]">Activity</h3>
            {session.activity.map((entry) => (
              <div key={entry.id} className="flex flex-col gap-2">
                <p className="flex items-center gap-1.5 font-body text-[12px] leading-[18px] text-[#666666]">
                  <Icon
                    name={entry.kind === "note" ? "sticky_note_2" : "person_add"}
                    size={14}
                    className="text-[#888888]"
                  />
                  {entry.kind === "note" ? (
                    <>
                      added a note <span className="text-[#bbbbbb]">•</span> By {entry.author}{" "}
                      <span className="text-[#bbbbbb]">•</span> {entry.at}
                    </>
                  ) : (
                    <>
                      assigned to <span className="font-medium text-[#1132ee]">{entry.assignee}</span>{" "}
                      <span className="text-[#bbbbbb]">•</span> By {entry.author}{" "}
                      <span className="text-[#bbbbbb]">•</span> {entry.at}
                    </>
                  )}
                </p>
                {entry.kind === "note" ? (
                  <div
                    className="rounded-md bg-[#ececec] px-3 py-2 font-body text-[13px] leading-[20px] whitespace-pre-wrap text-[#1a1a1a]"
                    dangerouslySetInnerHTML={{ __html: entry.text }}
                  />
                ) : null}
              </div>
            ))}
          </section>

          {session.closed ? (
            <p className="rounded-md bg-[#f3f3f3] px-3 py-2 font-body text-[13px] text-[#666666]">
              This care note is closed.
            </p>
          ) : (
            <section className="flex flex-col gap-2">
              <h3 className="font-body text-[14px] font-medium text-[#1a1a1a]">Add to Care Note</h3>
              <div className="overflow-hidden rounded-md border border-[#e6e6e6] bg-white">
                <div className="flex items-center gap-1 border-b border-[#eeeeee] px-2 py-1">
                  {TOOLS.map((tool) => (
                    <button
                      key={tool.command}
                      type="button"
                      aria-label={tool.label}
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => format(tool.command)}
                      className="flex size-7 items-center justify-center rounded hover:bg-black/5"
                    >
                      <Icon name={tool.icon} size={16} className="text-[#454545]" />
                    </button>
                  ))}
                  <button
                    type="button"
                    aria-label="Insert slash"
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={insertSlash}
                    className="flex size-7 items-center justify-center rounded font-body text-[14px] text-[#454545] hover:bg-black/5"
                  >
                    /
                  </button>
                </div>
                <div
                  ref={editorRef}
                  contentEditable
                  role="textbox"
                  aria-label="Write a note"
                  data-placeholder="Write a note..."
                  onInput={(event) => setDraftEmpty(event.currentTarget.innerText.trim().length === 0)}
                  className="care-note-editor min-h-[72px] px-3 py-2 font-body text-[13px] leading-[20px] text-[#1a1a1a] outline-none"
                />
              </div>
              <p className="flex items-center gap-1.5 font-body text-[12px] text-[#888888]">
                <Icon name="lock" size={14} className="text-[#888888]" />
                Once added, this entry cannot be changed.
              </p>
            </section>
          )}

          {!session.closed && (
            <section className="flex flex-col gap-3 border-t border-[#e6e6e6] pt-4">
              <div className="flex flex-col gap-1">
                <FieldLabel label="Assign as task (optional)" hint="This will appear in the tasks page" />
                <div className="flex min-w-0 flex-1 flex-col gap-2">
                  <div className="flex gap-4 border-b border-[#e6e6e6]">
                    {(["user", "group"] as const).map((kind) => (
                      <button
                        key={kind}
                        type="button"
                        onClick={() =>
                          patch({
                            assigneeKind: kind,
                            assignee: kind === "user" ? USERS[0] : GROUPS[0],
                          })
                        }
                        className={`pb-1 font-body text-[13px] ${
                          session.assigneeKind === kind
                            ? "border-b-2 border-[#1132ee] font-medium text-[#1132ee]"
                            : "text-[#666666]"
                        }`}
                      >
                        {kind === "user" ? "Individual User" : "Group"}
                      </button>
                    ))}
                  </div>
                  <SelectField
                    label={session.assigneeKind === "user" ? "Individual user" : "Group"}
                    value={session.assignee}
                    onChange={(assignee) => patch({ assignee })}
                    options={session.assigneeKind === "user" ? USERS : GROUPS}
                    placeholder={session.assigneeKind === "user" ? "Select a user" : "Select a group"}
                  />
                </div>
              </div>
              <div className="flex flex-col gap-1">
                <FieldLabel label="Task Priority" />
                <div className="min-w-0 flex-1">
                  <SelectField
                    label="Task priority"
                    value={session.priority}
                    onChange={(priority) => patch({ priority })}
                    options={PRIORITIES}
                    placeholder="No Priority"
                  />
                </div>
              </div>
            </section>
          )}
        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[#e6e6e6] pt-3">
          <button
            type="button"
            onClick={updateNote}
            disabled={session.closed || draftEmpty}
            className="h-9 rounded-full border border-[#1132ee] px-4 font-body text-[13px] font-medium text-[#1132ee] hover:bg-[rgba(17,50,238,0.06)] disabled:border-[#cccccc] disabled:text-[#aaaaaa]"
          >
            Update Care Note
          </button>
          {!session.closed && (
            <button
              type="button"
              onClick={closeNote}
              className="font-body text-[13px] font-medium text-[#d14343] hover:underline"
            >
              Close Note And Associated Tasks
            </button>
          )}
        </footer>
    </div>
  );
}
