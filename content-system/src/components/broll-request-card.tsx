import { BrollSlot, type BrollState } from "@/components/broll-slot";
import { Badge, Card } from "@/components/ui";
import { formatDate } from "@/lib/labels";

export type BrollRequestView = {
  id: string;
  title: string;
  instructions: string;
  orientation: "portrait" | "landscape";
  min_duration_seconds: number;
  reference_url: string;
  due_date: string | null;
  status: string;
};

/** One clip to film: what it is, how to shoot it, and the box to send it in. */
export function BrollRequestCard({ request, current }: { request: BrollRequestView; current: BrollState }) {
  return (
    <Card className={request.status === "needs_reshoot" ? "border-danger" : undefined}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h2 className="font-display text-xl text-ink">{request.title}</h2>
        {request.due_date && <Badge tone="warning">Due {formatDate(request.due_date)}</Badge>}
      </div>
      {request.instructions && <p className="mt-2 whitespace-pre-wrap text-ink">{request.instructions}</p>}
      <p className="mt-2 text-sm text-ink-2">
        Phone {request.orientation === "portrait" ? "upright" : "sideways"} · at least {request.min_duration_seconds} seconds
        {request.reference_url && (
          <>
            {" · "}
            <a href={request.reference_url} target="_blank" rel="noopener noreferrer" className="font-semibold text-ink underline">
              Watch an example
            </a>
          </>
        )}
      </p>
      <BrollSlot requestId={request.id} current={current} canSubmit />
    </Card>
  );
}
