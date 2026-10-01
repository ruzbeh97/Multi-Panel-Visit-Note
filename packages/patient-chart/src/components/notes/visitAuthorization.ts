// Links a booked visit to a tracker authorization and rolls the visit note's
// service-line units into that authorization's utilization.

export const AUTH_SERVICE_UNITS_EVENT = "patient-chart:auth-service-units";

const ORDER_AUTH_STORAGE_KEY = "prior-auth:order-records";
const VISIT_LINKS_KEY = "patient-chart:visit-authorizations";
const VISIT_SERVICES_PREFIX = "patient-chart:visit-services:";

export type AuthServiceUnitsDetail = {
  authId: string;
  scheduled: number;
  completed: number;
};

export type AuthChoice = {
  id: string;
  label: string;
};

type StoredAuth = {
  id?: string;
  authNumber?: string;
  state?: string;
  patient?: { name?: string };
  orderCpts?: Array<{ code?: string; orderTitle?: string }>;
  approvedUnitEntries?: Array<{ code?: string }>;
};

type VisitLink = {
  authId: string;
  status: "Scheduled" | "Completed";
};

export type StoredService = {
  id: string;
  kind: "procedure" | "hcpcs";
  code: string;
  description: string;
  modifier: string;
  icd10: string[];
  units: string;
  bookmarked: boolean;
};

function readJson(key: string): unknown {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeJson(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage can be unavailable in private browsing; the open visit still works in memory.
  }
}

function samePatient(name: string | undefined, patientName: string) {
  return (name ?? "").trim().toLowerCase() === patientName.trim().toLowerCase();
}

function loadAuthRecords(): StoredAuth[] {
  const parsed = readJson(ORDER_AUTH_STORAGE_KEY);
  return Array.isArray(parsed) ? (parsed as StoredAuth[]) : [];
}

function splitCodes(value: string | undefined): string[] {
  return (value ?? "")
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
}

function codesForAuth(record: StoredAuth): string[] {
  const codes = [
    ...(record.approvedUnitEntries ?? []).flatMap((entry) => splitCodes(entry.code)),
    ...(record.orderCpts ?? []).flatMap((order) => splitCodes(order.code)),
  ];
  return [...new Set(codes)];
}

function describeCode(record: StoredAuth, code: string): string {
  const order = (record.orderCpts ?? []).find((entry) => splitCodes(entry.code).includes(code));
  const title = order?.orderTitle?.replace(/ \([^)]+ Order\)$/, "").trim();
  return title || code;
}

function authLabel(record: StoredAuth): string {
  const codes = codesForAuth(record);
  const codeText = codes.slice(0, 3).join(", ");
  const number = record.authNumber?.trim();
  if (number && codeText) return `${number} · ${codeText}`;
  if (number) return number;
  if (codeText) return codeText;
  const title = record.orderCpts?.[0]?.orderTitle?.replace(/ \([^)]+ Order\)$/, "").trim();
  return title || record.state || "Authorization";
}

export function loadAuthChoices(patientName: string): AuthChoice[] {
  return loadAuthRecords()
    .filter((record) => record.id && samePatient(record.patient?.name, patientName))
    .map((record) => ({ id: record.id as string, label: authLabel(record) }));
}

function loadLinks(): Record<string, VisitLink> {
  const parsed = readJson(VISIT_LINKS_KEY);
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
  return parsed as Record<string, VisitLink>;
}

export function linkVisitAuthorization(
  visitId: string,
  authId: string,
  status: VisitLink["status"],
) {
  const links = loadLinks();
  links[visitId] = { authId, status };
  writeJson(VISIT_LINKS_KEY, links);
}

export function visitAuthorization(visitId: string): VisitLink | null {
  return loadLinks()[visitId] ?? null;
}

function servicesKey(visitId: string) {
  return `${VISIT_SERVICES_PREFIX}${visitId}`;
}

export function loadVisitServices(visitId: string): StoredService[] | null {
  const parsed = readJson(servicesKey(visitId));
  return Array.isArray(parsed) ? (parsed as StoredService[]) : null;
}

export function seedVisitServices(visitId: string, authId: string) {
  const record = loadAuthRecords().find((entry) => entry.id === authId);
  if (!record) return;
  const rows: StoredService[] = codesForAuth(record).map((code) => ({
    id: `svc-auth-${visitId}-${code}`,
    kind: /^J/i.test(code) ? "hcpcs" : "procedure",
    code,
    description: describeCode(record, code),
    modifier: "",
    icd10: [""],
    units: "",
    bookmarked: false,
  }));
  writeJson(servicesKey(visitId), rows);
}

function unitsFor(rows: Array<{ code?: string; units?: string }>, codes: Set<string>) {
  return rows.reduce((sum, row) => {
    const code = row.code?.trim() ?? "";
    if (!codes.has(code)) return sum;
    return sum + (parseFloat(row.units ?? "") || 0);
  }, 0);
}

export function syncVisitServiceUnits(visitId: string, rows: StoredService[]) {
  writeJson(servicesKey(visitId), rows);
  const link = visitAuthorization(visitId);
  if (!link) return;
  const record = loadAuthRecords().find((entry) => entry.id === link.authId);
  if (!record) return;
  const codes = new Set(codesForAuth(record));
  let completed = 0;
  for (const [id, entry] of Object.entries(loadLinks())) {
    if (entry.authId !== link.authId) continue;
    completed += unitsFor(loadVisitServices(id) ?? [], codes);
  }
  window.dispatchEvent(
    new CustomEvent<AuthServiceUnitsDetail>(AUTH_SERVICE_UNITS_EVENT, {
      detail: { authId: link.authId, scheduled: 0, completed },
    }),
  );
}
