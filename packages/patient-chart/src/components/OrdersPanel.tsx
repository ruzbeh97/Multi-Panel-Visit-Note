import { useState, type ReactNode } from "react";
import Icon from "./Icon";
import { PanelSearchField, PanelTitle, StickyPanelHeader } from "./chartPanelUi";
import HealthGorillaLabView from "./HealthGorillaLabView";
import PdfViewer from "./pdf/PdfViewer";
import { pastOrderDocKey } from "./pdf/AttachmentDocument";
import {
  analyteFlag,
  healthGorillaLab,
  ORDER_CATEGORIES,
  ORDER_CATEGORY_LABELS,
  PAST_ORDERS,
  type OrderCategory,
} from "../data/chart";

const ICON_TONES = {
  blue: "text-[#1132ee]",
  orange: "text-[#ffad33]",
};

type PastOrder = (typeof PAST_ORDERS)[number];

const STATUS_STYLES: Record<string, { surface: string; tone: string; icon: string }> = {
  Submitted: { surface: "bg-[rgba(79,176,115,0.12)]", tone: "text-[#4fb073]", icon: "check" },
  Completed: { surface: "bg-[rgba(79,176,115,0.12)]", tone: "text-[#4fb073]", icon: "check" },
  "In Progress": { surface: "bg-[rgba(255,173,51,0.14)]", tone: "text-[#c98a1b]", icon: "schedule" },
  Cancelled: { surface: "bg-[rgba(102,102,102,0.12)]", tone: "text-[#666666]", icon: "cancel" },
};

function RailGroup({
  label,
  count,
  open,
  onToggle,
  children,
}: {
  label: string;
  count: number;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  return (
    <div className="flex w-full flex-col items-start">
      <button type="button" onClick={onToggle} aria-expanded={open} className="flex w-full items-center gap-1 py-2">
        <span className="flex items-center gap-[10px]">
          <span aria-hidden className="h-[22px] w-[2px] shrink-0 bg-[#1132ee]" />
          <span className="font-body text-[14px] font-medium leading-[22px] text-[#1132ee]">
            {label} ({count})
          </span>
        </span>
        <Icon name={open ? "expand_less" : "expand_more"} size={16} className="text-[#1132ee]" />
      </button>
      {open && children}
    </div>
  );
}

function OrderRow({ order }: { order: PastOrder }) {
  const [open, setOpen] = useState(false);
  const healthGorilla = order.category === "Health Gorilla Labs";
  const lab = healthGorilla ? healthGorillaLab(order.title) : undefined;
  const hasAbnormal = lab?.analytes.some((analyte) => analyteFlag(analyte) !== null) ?? false;

  return (
    <div className="flex w-full items-stretch gap-[10px]">
      <span aria-hidden className="my-1 w-[2px] shrink-0 bg-[#1132ee]" />
      <div className="flex min-w-0 flex-1 flex-col border-b border-[#e6e6e6] py-4">
        <div className="flex w-full items-center gap-1">
          <span className="flex size-7 shrink-0 items-center justify-center">
            <Icon name={order.icon} size={20} className={ICON_TONES[order.tone]} />
          </span>
          <p className="min-w-0 flex-1 truncate font-body text-[14px] font-medium leading-[22px] text-[#1a1a1a]">
            {order.title}
          </p>
          <button
            type="button"
            onClick={() => setOpen((current) => !current)}
            aria-expanded={open}
            className={`flex size-7 shrink-0 items-center justify-center rounded-full ${
              open ? "bg-[rgba(17,50,238,0.08)]" : "hover:bg-black/5"
            }`}
            aria-label={
              healthGorilla
                ? `${open ? "Hide" : "View"} ${order.title} results`
                : `${open ? "Hide" : "Open"} the ${order.title} order as a PDF`
            }
          >
            <Icon
              name={healthGorilla ? "visibility" : "picture_as_pdf"}
              size={20}
              className={open ? "text-[#1132ee]" : "text-[#1a1a1a]"}
            />
          </button>
        </div>

        <p className="w-full pt-2 font-body text-[14px] leading-[22px] text-[#666666]">
          {lab ? (
            <>
              {order.created.split(" ")[0]} | {lab.orderingProvider}
            </>
          ) : (
            <>
              {order.orderSet} - Created on {order.created} | {order.recipient}
            </>
          )}
        </p>

        <div className="flex items-center gap-2 pt-2">
          {(() => {
            const style = STATUS_STYLES[order.status] ?? STATUS_STYLES.Submitted;
            return (
              <span
                className={`flex items-center gap-1 rounded-full py-[5px] pl-2 pr-[14px] font-body text-[12px] font-medium leading-[18px] text-[#0f0f0f] ${style.surface}`}
              >
                <Icon name={style.icon} size={16} className={style.tone} />
                {order.status}
              </span>
            );
          })()}
          {order.status === "Completed" && hasAbnormal && (
            <span className="flex items-center rounded-full bg-[#fdecee] py-[5px] px-[14px] font-body text-[12px] font-medium leading-[18px] text-[#c2374a]">
              Abnormal
            </span>
          )}
        </div>

        {open &&
          (healthGorilla ? (
            <HealthGorillaLabView title={order.title} />
          ) : (
            <PdfViewer fileName={pastOrderDocKey(order)} />
          ))}
      </div>
    </div>
  );
}

export default function OrdersPanel({ onClose }: { onClose: () => void }) {
  const [query, setQuery] = useState("");
  const [closedCategories, setClosedCategories] = useState<OrderCategory[]>([]);

  const search = query.trim().toLowerCase();
  const orders = PAST_ORDERS.filter((order) =>
    search
      ? [order.title, order.orderSet, order.created, order.recipient, order.status, order.category].some((field) =>
          field.toLowerCase().includes(search),
        )
      : true,
  );

  const groups = ORDER_CATEGORIES.map((category) => ({
    category,
    orders: orders.filter((order) => order.category === category),
  })).filter((group) => group.orders.length > 0);

  function toggleCategory(category: OrderCategory) {
    setClosedCategories((prev) =>
      prev.includes(category) ? prev.filter((entry) => entry !== category) : [...prev, category],
    );
  }

  return (
    <aside className="scrollbar-thin sticky top-0 flex h-full w-full min-w-0 flex-col overflow-y-auto border-l border-[#e6e6e6] bg-white">
      <StickyPanelHeader>
        <PanelTitle title="Orders" onClose={onClose} />
        <div className="flex w-full items-center gap-1.5 pt-4">
          <PanelSearchField
            value={query}
            onChange={setQuery}
            ariaLabel="Search orders"
            clearLabel="Clear order search"
          />
          <button
            type="button"
            className="flex size-7 shrink-0 items-center justify-center rounded-full hover:bg-black/5"
            aria-label="Filter orders"
          >
            <Icon name="filter_alt" size={20} className="text-[#1a1a1a]" />
          </button>
        </div>
        <div className="flex w-full flex-wrap items-center gap-2 pb-3 pt-2">
          {ORDER_CATEGORIES.map((category) => (
            <span key={category} className="font-body text-[14px] leading-[22px] text-[#666666]">
              {PAST_ORDERS.filter((order) => order.category === category).length} {category}
            </span>
          ))}
        </div>
      </StickyPanelHeader>

      <div className="flex w-full flex-col items-start px-4 pb-10">
        {groups.map((group) => (
          <RailGroup
            key={group.category}
            label={ORDER_CATEGORY_LABELS[group.category]}
            count={group.orders.length}
            open={!closedCategories.includes(group.category)}
            onToggle={() => toggleCategory(group.category)}
          >
            {group.orders.map((order) => (
              <OrderRow key={`${order.title}-${order.created}`} order={order} />
            ))}
          </RailGroup>
        ))}

        {groups.length === 0 && (
          <p className="w-full py-4 font-body text-[14px] leading-[22px] text-[#666666]">No orders to show.</p>
        )}
      </div>
    </aside>
  );
}
