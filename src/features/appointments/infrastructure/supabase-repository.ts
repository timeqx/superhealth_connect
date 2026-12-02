import type { SupabaseClient } from "@supabase/supabase-js";
import type { AppointmentRepository } from "../domain/appointment";
export function appointmentRepository(
  client: SupabaseClient,
): AppointmentRepository {
  return {
    async request(slotId, key, recipient) {
      const { data, error } = await client.rpc("request_appointment", {
        p_slot: slotId,
        p_key: key,
        p_child_name: recipient.childName ?? null,
        p_child_birth_date: recipient.childBirthDate ?? null,
        p_child_sex_at_birth: recipient.childSexAtBirth ?? null,
      });
      if (error) throw error;
      return data as { id: string; public_reference: string };
    },
  };
}
