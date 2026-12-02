import { Input } from "@/shared/ui/input";
import { DateField } from "@/shared/ui/date-field";
import { childSexOptions, selfVisit, type ChildDetails } from "../domain/child-details";

export function AppointmentRecipient({ recipient, today, onChange, staff = false }: {
  recipient: ChildDetails;
  today: string;
  onChange: (details: ChildDetails) => void;
  staff?: boolean;
}) {
  const { childName, childBirthDate, childSexAtBirth } = recipient;
  return <>
    <label>Who is the appointment for?
      <select value={childName === null ? "self" : "child"} onChange={event => onChange(event.target.value === "child" ? { ...selfVisit, childName: "" } : selfVisit)}>
        <option value="self">{staff ? "Account holder" : "Myself"}</option>
        <option value="child">{staff ? "Account holder’s child" : "My child"}</option>
      </select>
    </label>
    {childName !== null && <>
      <label>Child’s full name
        <Input value={childName} onChange={event => onChange({ ...recipient, childName: event.target.value })} required maxLength={160} pattern={".*\\S.*"} />
      </label>
      <div className="field">
        <label htmlFor="child-birth-date">Child’s date of birth (optional)</label>
        <DateField id="child-birth-date" aria-label="Child’s date of birth" value={childBirthDate ?? ""} max={today}
          onValueChange={date => onChange({ ...recipient, childBirthDate: date || null })} />
      </div>
      <label>Sex at birth (optional)
        <select value={childSexAtBirth ?? ""} onChange={event => onChange({ ...recipient, childSexAtBirth: event.target.value || null })}>
          <option value="">Not provided</option>
          {childSexOptions.map(sex => <option key={sex}>{sex}</option>)}
        </select>
      </label>
      <p className="caption">The parent’s verified account covers this booking. No child ID is required.</p>
    </>}
  </>;
}
