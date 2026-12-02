"use client";
import { selfVisit, childVisitDetails } from "../domain/child-details";
import { AppointmentRecipient } from "./appointment-recipient";
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Slot } from "../domain/appointment";
import { formatDate, formatTime, manilaDate } from "@/shared/lib/time";
import { book } from "@/server/actions";
import { Button } from "@/shared/ui/button";
import { DateField } from "@/shared/ui/date-field";
import { Card } from "@/shared/ui/components";
import { BookingStepper } from "@/shared/ui/care-components";
import { CalendarDays } from "lucide-react";
export function SlotPicker({
  slots,
  value,
  onChange,
  asOf,
}: {
  slots: Slot[];
  value: string;
  onChange: (id: string) => void;
  asOf: string;
}) {
  const dates = [...new Set(slots.map((s) => manilaDate(s.starts_at)))].sort();
  const [date, setDate] = useState(() => {
    const selected = slots.find((s) => s.id === value);
    return selected ? manilaDate(selected.starts_at) : dates[0] || "";
  });
  const sessions = slots.filter((s) => manilaDate(s.starts_at) === date);
  return (
    <div className="stack">
      <label className="field">
        Visit date · Philippine time
        <DateField
          aria-label="Visit date · Philippine time"
          value={date}
          min={dates[0]}
          max={dates.at(-1)}
          disabled={!dates.length}
          onValueChange={(value) => {
            setDate(value);
            onChange("");
          }}
        />
      </label>
      <p className="caption">
        Choose a date, then a session. Each session has its own patient slots;
        your request reserves one place in the session you choose.
      </p>
      <fieldset className="slot-list">
        <legend>Choose a session</legend>
        {sessions.map((s) => {
          const unavailable =
            s.remaining <= 0 || Date.parse(s.starts_at) <= Date.parse(asOf);
          return (
            <label className="slot-option" key={s.id}>
              <input
                type="radio"
                name="session"
                value={s.id}
                checked={value === s.id}
                disabled={unavailable}
                onChange={() => onChange(s.id)}
                required
              />
              <span>
                <strong>
                  {formatTime(s.starts_at)}–{formatTime(s.ends_at)}
                </strong>
                <small>
                  {s.remaining <= 0
                    ? "Full · no patient slots available"
                    : unavailable
                      ? "Unavailable · session has started"
                      : `${s.remaining} patient ${s.remaining === 1 ? "slot" : "slots"} available`}
                </small>
              </span>
            </label>
          );
        })}
        {!sessions.length && (
          <p className="notice">
            No sessions available on this date. Choose another date or service.
          </p>
        )}
      </fieldset>
    </div>
  );
}
export function BookingForm({
  slots,
  service,
  asOf,
}: {
  slots: Slot[];
  service: string;
  asOf: string;
}) {
  const [recipient, setRecipient] = useState(selfVisit);
  const { childName, childBirthDate, childSexAtBirth } = recipient;
  const [slot, setSlot] = useState("");
  const router = useRouter();
  const [review, setReview] = useState(false);
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const [key, setKey] = useState("");
  const selected = slots.find((s) => s.id === slot);
  return (
    <div className="stack">
      <BookingStepper step={review ? 3 : 2} />
      <div className="booking-layout">
        <Card>
          <form
            className="form"
            onSubmit={async (event) => {
              event.preventDefault();
              if (!selected || selected.remaining <= 0) return;
              if (Date.parse(selected.starts_at) <= Date.parse(asOf)) {
                setMessage(
                  "This session has started. Please choose another session.",
                );
                return;
              }
              if (!review) {
                setReview(true);
                return;
              }
              setPending(true);
              const retryKey = key || crypto.randomUUID();
              setKey(retryKey);
              try {
                const result = await book({ slotId: slot, key: retryKey, ...recipient });
                setMessage(result.message);
                if (result.redirectTo)
                  router.push(result.redirectTo);
              } catch {
                setMessage(
                  "The connection was interrupted. Retry this request to check whether it was saved.",
                );
              } finally {
                setPending(false);
              }
            }}
          >
            <h2>{review ? "One last look." : "Choose a session for your visit."}</h2>
            <p>
              {review
                ? "Check your details before sending your request to the center."
                : "Select the session time that suits you, such as 8:00–9:00 AM or 9:00–10:00 AM. All times are Philippine time."}
            </p>
            {!review ? (
              <>
                <AppointmentRecipient recipient={recipient} today={manilaDate(asOf)} onChange={details => {
                  setRecipient(details);
                  setKey("");
                  setMessage("");
                }} />
                <SlotPicker
                  slots={slots}
                  value={slot}
                  asOf={asOf}
                  onChange={(id) => {
                    setSlot(id);
                    setKey("");
                    setMessage("");
                  }}
                />
              </>
            ) : (
              <>
                <div className="visit-date">
                  <CalendarDays size={24} />
                  <div>
                    <strong>{service}</strong>
                    <p>{childName === null ? "For myself" : `For my child · ${childName.trim()}`}</p>
                    {(childBirthDate || childSexAtBirth) && <p>{childVisitDetails(childBirthDate, childSexAtBirth, selected?.starts_at)}</p>}
                    <p>
                      {selected &&
                        `${formatDate(selected.starts_at)} · ${formatTime(selected.starts_at)}–${formatTime(selected.ends_at)}`}
                    </p>
                  </div>
                </div>
                <p className="notice">
                  Submitting reserves one patient slot in this session while staff reviews your request.
                  It is not a confirmed appointment or queue ticket.
                </p>
              </>
            )}
            {message && (
              <p role="status" className="notice">
                {message}
              </p>
            )}
            <div className="actions">
              <Button type="submit" disabled={pending || !selected}>
                {pending
                  ? "Submitting…"
                  : review
                    ? "Submit request"
                    : "Review request"}
              </Button>
              {review && (
                <Button
                  variant="outline"
                  type="button"
                  disabled={pending}
                  onClick={() => setReview(false)}
                >
                  Edit request
                </Button>
              )}
            </div>
          </form>
        </Card>
        <Card className="booking-summary" soft>
          <p className="eyebrow">YOUR VISIT SUMMARY</p>
          <h2>{service}</h2>
          <dl>
            <dt>Appointment for</dt>
            <dd>{childName === null ? "Myself" : childName.trim() || "My child"}</dd>
            <dt>Date</dt>
            <dd>
              {selected
                ? formatDate(selected.starts_at)
                : "Choose your visit date"}
            </dd>
            <dt>Session</dt>
            <dd>
              {selected
                ? `${formatTime(selected.starts_at)}–${formatTime(selected.ends_at)}`
                : "Select an available session"}
            </dd>
            <dt>Location</dt>
            <dd>Batasan Hills Super Health Center</dd>
          </dl>
          <p className="caption">
            Staff approval confirms your appointment. A queue ticket is issued
            only after staff check-in.
          </p>

        </Card>
      </div>
    </div>
  );
}
