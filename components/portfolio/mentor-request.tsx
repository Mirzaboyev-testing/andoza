"use client";

import { cn } from "@/lib/format";
import { requestMentorReview } from "@/lib/actions/portfolio";
import { ActionForm, SubmitButton } from "@/components/ui/action-form";
import { Modal, useCloseModal } from "@/components/ui/modal";
import { Button, Field, inputClass } from "@/components/ui/primitives";

// "Mentor ko‘rigini so‘rash": the owner asks a senior designer to review this card.
// Seniors answer from their mentor inbox (career module).

function RequestForm({ projectId, projectTitle }: { projectId: string; projectTitle: string }) {
  const close = useCloseModal();
  return (
    <ActionForm action={requestMentorReview} onSuccess={close} className="grid gap-4">
      <input type="hidden" name="projectId" value={projectId} />
      <div className="rounded-2xl border border-rule bg-paper px-4 py-3 text-[13px] text-muted">
        Karta: <b className="text-ink">«{projectTitle}»</b> — mentor barcha muhrlangan bosqichlarni ko‘radi.
      </div>
      <Field label="Savolingiz" hint="Aniq savol aniq javob oladi">
        <textarea
          id="mentor-request"
          name="request"
          rows={4}
          required
          minLength={10}
          maxLength={400}
          placeholder="Masalan: andozam fabrikaga tayyormi? Tech pack’da nima yetishmaydi?"
          className={cn(inputClass, "resize-none")}
        />
      </Field>
      <p className="text-[12.5px] leading-snug text-muted">Senior va art-direktor darajasidagi dizaynerlar odatda 2–3 kun ichida javob beradi. Izoh shu kartada ko‘rinadi.</p>
      <SubmitButton size="lg" pendingText="Yuborilmoqda…">
        So‘rov yuborish
      </SubmitButton>
    </ActionForm>
  );
}

export function MentorRequestButton({ projectId, projectTitle }: { projectId: string; projectTitle: string }) {
  return (
    <Modal
      title="Mentor ko‘rigini so‘rash"
      description="Tajribali dizayner kartangizni ko‘rib, yozma izoh qoldiradi"
      trigger={(open) => (
        <Button onClick={open} variant="ghost">
          Mentor ko‘rigini so‘rash
        </Button>
      )}
    >
      <RequestForm projectId={projectId} projectTitle={projectTitle} />
    </Modal>
  );
}
