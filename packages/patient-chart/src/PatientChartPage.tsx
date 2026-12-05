import { useRef, useState } from "react";
import AllergiesPanel from "./components/AllergiesPanel";
import AssistantColumn from "./components/AssistantColumn";
import AttachmentsPage from "./components/AttachmentsPage";
import AttachmentsPanel from "./components/AttachmentsPanel";
import ChartTimelinePanel from "./components/ChartTimelinePanel";
import DiagnosisPanel from "./components/DiagnosisPanel";
import DemographicsPage from "./components/DemographicsPage";
import TasksPage from "./components/TasksPage";
import AllergiesPage from "./components/AllergiesPage";
import VitalsPage from "./components/VitalsPage";
import ImmunizationsPage from "./components/ImmunizationsPage";
import ProblemListPage from "./components/ProblemListPage";
import OrdersPage from "./components/OrdersPage";
import VisitsNotesPage from "./components/VisitsNotesPage";
import MedicationsPage from "./components/MedicationsPage";
import MedicationsPanel from "./components/MedicationsPanel";
import MessagesPanel from "./components/MessagesPanel";
import NoteOutlineRail from "./components/NoteOutlineRail";
import OrdersPanel from "./components/OrdersPanel";
import OverlayScrollbar from "./components/OverlayScrollbar";
import PanelNavBar, {
  ACTIVITY_ICON,
  ALLERGIES_ICON,
  ATTACHMENTS_ICON,
  DIAGNOSIS_ICON,
  MEDICATIONS_ICON,
  MESSAGES_ICON,
  ORDERS_ICON,
  PAST_NOTE_ICON,
  TIMELINE_ICON,
} from "./components/PanelNavBar";
import PastNotePanel from "./components/PastNotePanel";
import PastVisitNoteView from "./components/PastVisitNoteView";
import PatientActivityPanel from "./components/PatientActivityPanel";
import PatientHeader from "./components/PatientHeader";
import ResizableSidePanel, {
  SIDE_PANEL_MIN_WIDTH,
} from "./components/ResizableSidePanel";
import AiSummaryCard from "./components/notes/AiSummaryCard";
import AssessmentSection from "./components/notes/AssessmentSection";
import { DEFAULT_NOTE_VISIT_ID, NoteStoreProvider } from "./components/notes/noteStore";
import { SnippetEffectsProvider } from "./components/notes/snippets/SnippetEffectsContext";
import ObjectiveSection from "./components/notes/ObjectiveSection";
import OrdersSection from "./components/notes/OrdersSection";
import BillingDetailsSection from "./components/notes/BillingDetailsSection";
import PlanSection from "./components/notes/PlanSection";
import SubjectiveSection from "./components/notes/SubjectiveSection";
import { CURRENT_VISIT_NOTE_ID } from "./data/chart";

const SIDE_PANELS = [
  PAST_NOTE_ICON,
  ATTACHMENTS_ICON,
  DIAGNOSIS_ICON,
  MEDICATIONS_ICON,
  ALLERGIES_ICON,
  ORDERS_ICON,
  MESSAGES_ICON,
  ACTIVITY_ICON,
  TIMELINE_ICON,
];

export type PatientChartPageProps = {
  /** demo = standalone visit-note chrome. embedded = hosted inside another app shell. */
  variant?: "demo" | "embedded";
  railOutside?: boolean;
  assistantOpen?: boolean;
  onAssistantOpenChange?: (open: boolean) => void;
};

export default function PatientChartPage({
  variant = "embedded",
  railOutside = false,
  assistantOpen: assistantOpenProp,
}: PatientChartPageProps) {
  const demo = variant === "demo";
  const [activePanel, setActivePanel] = useState<string | null>(null);
  const internalAssistantOpen = false;
  const [panelWidth, setPanelWidth] = useState(SIDE_PANEL_MIN_WIDTH);
  const [openedPastNoteId, setOpenedPastNoteId] = useState<string | null>(null);
  const [pastNoteSelection, setPastNoteSelection] = useState<string | null>(null);
  const [timelineScroll, setTimelineScroll] = useState<number | null>(null);
  const [returnToTimeline, setReturnToTimeline] = useState(false);
  const [activeTab, setActiveTab] = useState("Visits & Notes");
  const [currentVisitOpen, setCurrentVisitOpen] = useState(false);
  const [blankVisitId, setBlankVisitId] = useState<string | null>(null);
  const noteScrollRef = useRef<HTMLDivElement>(null);
  const openVisitId = blankVisitId ?? DEFAULT_NOTE_VISIT_ID;

  const assistantOpen = assistantOpenProp ?? internalAssistantOpen;

  const attachmentsTabOpen = activeTab === "Attachments";
  const demographicsTabOpen = activeTab === "Demographics";
  const tasksTabOpen = activeTab === "Tasks";
  const allergiesTabOpen = activeTab === "Allergies";
  const vitalsTabOpen = activeTab === "Vitals";
  const immunizationsTabOpen = activeTab === "Immunizations";
  const problemListTabOpen = activeTab === "Problem List";
  const ordersTabOpen = activeTab === "Orders";
  const medicationsTabOpen = activeTab === "Medications";
  const visitsTabOpen = activeTab === "Visits & Notes";
  const sidePanelOpen =
    openedPastNoteId === null &&
    activePanel !== null &&
    SIDE_PANELS.includes(activePanel);

  function selectPanel(icon: string) {
    setActivePanel((current) => (current === icon ? null : icon));
  }

  function openPastVisit(noteId: string) {
    // Today's visit is the editable note, not a signed one.
    if (noteId === CURRENT_VISIT_NOTE_ID) {
      setBlankVisitId(null);
      setOpenedPastNoteId(null);
      setCurrentVisitOpen(true);
      setActivePanel(null);
      return;
    }
    setCurrentVisitOpen(false);
    setBlankVisitId(null);
    setOpenedPastNoteId(noteId);
    setActivePanel(null);
  }

  function selectTab(tab: string) {
    setActiveTab(tab);
    setCurrentVisitOpen(false);
    setBlankVisitId(null);
    setOpenedPastNoteId(null);
    setActivePanel(null);
  }

  function selectNavPanel(icon: string) {
    if (openedPastNoteId) {
      setOpenedPastNoteId(null);
      setActivePanel(icon);
      return;
    }
    selectPanel(icon);
  }

  function closePanel() {
    setActivePanel(null);
  }

  const panelContent = (
    <>
      {activePanel === PAST_NOTE_ICON && (
        <PastNotePanel
          onClose={closePanel}
          onOpenVisit={openPastVisit}
          selectedNoteId={pastNoteSelection}
          onBackToTimeline={
            returnToTimeline
              ? () => {
                  setReturnToTimeline(false);
                  setActivePanel(TIMELINE_ICON);
                }
              : undefined
          }
        />
      )}
      {activePanel === ATTACHMENTS_ICON && (
        <AttachmentsPanel onClose={closePanel} />
      )}
      {activePanel === DIAGNOSIS_ICON && (
        <DiagnosisPanel onClose={closePanel} />
      )}
      {activePanel === MEDICATIONS_ICON && (
        <MedicationsPanel onClose={closePanel} />
      )}
      {activePanel === ALLERGIES_ICON && (
        <AllergiesPanel onClose={closePanel} />
      )}
      {activePanel === ORDERS_ICON && <OrdersPanel onClose={closePanel} />}
      {activePanel === MESSAGES_ICON && (
        <MessagesPanel onClose={closePanel} />
      )}
      {activePanel === ACTIVITY_ICON && (
        <PatientActivityPanel onClose={closePanel} />
      )}
      {activePanel === TIMELINE_ICON && (
        <ChartTimelinePanel
          onClose={closePanel}
          initialScrollTop={timelineScroll}
          onOpenVisitNote={(noteId, scrollTop) => {
            setPastNoteSelection(noteId);
            setTimelineScroll(scrollTop);
            setReturnToTimeline(true);
            setOpenedPastNoteId(null);
            setActivePanel(PAST_NOTE_ICON);
          }}
        />
      )}
    </>
  );

  const noteFrame = (
    <div
      className={
        demo && railOutside
          ? "flex h-full min-h-0 min-w-0 flex-1 items-stretch overflow-hidden rounded-lg border border-[#e6e6e6] bg-white"
          : "flex h-full min-h-0 min-w-0 flex-1 items-stretch"
      }
    >
      <div
        className={`flex h-full min-w-0 flex-1 flex-col items-start overflow-hidden bg-white ${
          demo && railOutside ? "" : "rounded-lg border border-[#e6e6e6]"
        }`}
      >
        <PatientHeader
          activePanel={openedPastNoteId ? null : activePanel}
          onSelectPanel={(icon) => {
            if (openedPastNoteId) {
              setOpenedPastNoteId(null);
              setActivePanel(icon);
              return;
            }
            selectPanel(icon);
          }}
          activeTab={activeTab}
          onSelectTab={selectTab}
          showVisitNoteHeader={currentVisitOpen}
        />

        <div
          className={`flex min-h-0 w-full flex-1 items-start bg-white ${
            demo ? "flex-col bg-[#f7f7f7]" : ""
          }`}
        >
          <div
            className={`flex min-h-0 w-full flex-1 self-stretch items-start ${demo ? "gap-0 bg-white" : ""}`}
          >
            {demographicsTabOpen ? (
              <DemographicsPage />
            ) : tasksTabOpen ? (
              <TasksPage />
            ) : allergiesTabOpen ? (
              <AllergiesPage />
            ) : vitalsTabOpen ? (
              <VitalsPage />
            ) : immunizationsTabOpen ? (
              <ImmunizationsPage />
            ) : problemListTabOpen ? (
              <ProblemListPage />
            ) : ordersTabOpen ? (
              <OrdersPage />
            ) : attachmentsTabOpen ? (
              <AttachmentsPage />
            ) : medicationsTabOpen ? (
              <MedicationsPage />
            ) : visitsTabOpen && !currentVisitOpen && !openedPastNoteId ? (
              <VisitsNotesPage
                onOpenCurrentVisit={() => {
                  setBlankVisitId(null);
                  setCurrentVisitOpen(true);
                  setOpenedPastNoteId(null);
                }}
                onOpenPastVisit={openPastVisit}
                onOpenBlankVisit={(noteId) => {
                  setBlankVisitId(noteId);
                  setCurrentVisitOpen(true);
                  setOpenedPastNoteId(null);
                }}
              />
            ) : openedPastNoteId ? (
              <PastVisitNoteView
                noteId={openedPastNoteId}
                onBack={() => setOpenedPastNoteId(null)}
              />
            ) : (
              <div className="relative flex min-h-0 min-w-0 flex-1 self-stretch">
                <div
                  ref={noteScrollRef}
                  data-note-scroll
                  className={`scrollbar-none flex h-full min-h-0 w-full items-stretch overflow-x-clip overflow-y-auto ${
                    sidePanelOpen ? "gap-0" : "gap-[60px] pr-[60px]"
                  }`}
                >
                  <NoteOutlineRail />
                  <div
                    data-note-main
                    className={`flex min-h-full min-w-0 flex-1 items-start ${
                      sidePanelOpen ? "" : "justify-center"
                    }`}
                  >
                    <main
                      key={openVisitId}
                      // The trailing space lets the last section (Billing Details) scroll up
                      // to the top of the viewport instead of being stuck at the bottom.
                      className={`flex w-full flex-col items-start gap-10 px-4 pt-10 pb-[70vh] ${
                        sidePanelOpen ? "" : "max-w-[900px]"
                      }`}
                    >
                      {!blankVisitId && <AiSummaryCard />}
                      <SubjectiveSection />
                      <ObjectiveSection />
                      <AssessmentSection />
                      <PlanSection />
                      <OrdersSection key={`orders-${openVisitId}`} />
                      <BillingDetailsSection key={`billing-${openVisitId}`} />
                    </main>
                  </div>
                </div>
                <OverlayScrollbar targetRef={noteScrollRef} />
              </div>
            )}

            {sidePanelOpen && (!demo || !railOutside) && (
              <ResizableSidePanel width={panelWidth} onWidthChange={setPanelWidth}>
                {panelContent}
              </ResizableSidePanel>
            )}
            {(!demo || !railOutside) && (
              <PanelNavBar
                active={openedPastNoteId ? null : activePanel}
                onSelect={selectNavPanel}
              />
            )}
          </div>
        </div>
      </div>

      {demo && railOutside && sidePanelOpen && (
        <ResizableSidePanel
          variant="standalone"
          width={panelWidth}
          onWidthChange={setPanelWidth}
        >
          {panelContent}
        </ResizableSidePanel>
      )}

      {demo && railOutside && (
        <PanelNavBar
          variant="standalone"
          active={openedPastNoteId ? null : activePanel}
          onSelect={selectNavPanel}
        />
      )}
    </div>
  );

  const chart = (
    <NoteStoreProvider
      activeVisit={
        currentVisitOpen
          ? { id: openVisitId, blank: Boolean(blankVisitId) }
          : undefined
      }
    >
      <SnippetEffectsProvider>
        <div
          className={
            demo
              ? "flex h-full min-h-0 w-full flex-1 items-start gap-2"
              : "flex h-full min-h-0 min-w-0 flex-1 items-stretch"
          }
        >
          {noteFrame}
          {demo && assistantOpen && <AssistantColumn />}
        </div>
      </SnippetEffectsProvider>
    </NoteStoreProvider>
  );

  if (demo) {
    return chart;
  }

  return (
    <div className="relative flex h-full min-h-0 w-full items-stretch gap-2 bg-[#f1f3fe] p-2">
      {chart}
    </div>
  );
}
