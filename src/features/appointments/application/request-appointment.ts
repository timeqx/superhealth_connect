import type { AppointmentRepository } from "../domain/appointment";
import { childSexOptions } from "../domain/child-details";
import { validDateOnly } from "@/shared/lib/date-field";
import { manilaDate } from "@/shared/lib/time";
import { z } from "zod";

export const recipientSchema = z.object({
  childName: z.string().trim().min(1, "Enter the child’s full name.").max(160).nullish(),
  childBirthDate: z.string().refine(value => validDateOnly(value) && value <= manilaDate(new Date()), "Enter a valid birth date on or before today.").nullish(),
  childSexAtBirth: z.enum(childSexOptions).nullish(),
}).refine(p => p.childName || (!p.childBirthDate && !p.childSexAtBirth), "Child details require a child’s name.");

const requestSchema = recipientSchema.safeExtend({ slotId: z.uuid(), key: z.uuid() });

export async function requestAppointment(repository: AppointmentRepository, input: unknown) {
  const { slotId, key, ...recipient } = requestSchema.parse(input);
  return repository.request(slotId, key, recipient);
}
