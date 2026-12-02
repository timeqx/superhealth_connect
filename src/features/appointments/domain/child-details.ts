import { displayDateInput } from "@/shared/lib/date-field";
import { manilaDate } from "@/shared/lib/time";

export const childSexOptions = ["Female", "Male", "Intersex"] as const;
export type ChildDetails = {
  childName: string | null;
  childBirthDate: string | null;
  childSexAtBirth: string | null;
};
export const selfVisit: ChildDetails = { childName: null, childBirthDate: null, childSexAtBirth: null };

export function ageAtVisit(birthDate: string, visitDate: string) {
  const [birthYear, birthMonth, birthDay] = birthDate.split("-").map(Number);
  const [year, month, day] = visitDate.split("-").map(Number);
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  let months = (year - birthYear) * 12 + month - birthMonth;
  if (day < Math.min(birthDay, lastDay)) months--;
  if (months <= 0) {
    const days = (Date.parse(visitDate) - Date.parse(birthDate)) / 86400000;
    return `${days} ${days === 1 ? "day" : "days"}`;
  }
  if (months < 24) return `${months} ${months === 1 ? "month" : "months"}`;
  return `${Math.floor(months / 12)} years`;
}

export function childVisitDetails(birthDate?: string | null, sex?: string | null, startsAt?: string) {
  return [
    birthDate && `Born ${displayDateInput(birthDate)}`,
    birthDate && startsAt && `Age at visit · ${ageAtVisit(birthDate, manilaDate(startsAt))}`,
    sex && `Sex at birth · ${sex}`,
  ].filter(Boolean).join(" / ");
}
