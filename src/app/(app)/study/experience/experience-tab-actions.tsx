"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Modal } from "@/components/modal";
import { Alert } from "@/components/ui";
import { createExperience } from "./actions";
import { ExperienceKindsPanel, type ExperienceKindRow } from "./experience-kinds-panel";
import { ExperienceForm } from "./new/experience-form";

type KindOption = { id: number; name: string };

export function ExperienceTabActions({
  admin,
  kinds,
  kindRows,
}: {
  admin: boolean;
  kinds: KindOption[];
  kindRows: ExperienceKindRow[];
}) {
  const router = useRouter();
  const [newOpen, setNewOpen] = useState(false);
  const [kindsOpen, setKindsOpen] = useState(false);

  function onCreated(id: number) {
    setNewOpen(false);
    router.push(`/study/experience?play=${id}`);
    router.refresh();
  }

  return (
    <>
      {admin && (
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => setKindsOpen(true)}>
          Manage kinds
        </button>
      )}
      <button type="button" className="btn btn-primary btn-sm" onClick={() => setNewOpen(true)}>
        + Upload video
      </button>

      <Modal
        open={newOpen}
        onClose={() => setNewOpen(false)}
        title="Upload video"
        description="Choose a kind and one or more video files. You can upload several at once."
      >
        {kinds.length === 0 ? (
          <Alert tone="info">The admin has not added any kinds yet. Add kinds first so members can categorize videos.</Alert>
        ) : (
          <ExperienceForm
            kinds={kinds}
            action={createExperience}
            onSuccess={onCreated}
            showCancel
            onCancel={() => setNewOpen(false)}
          />
        )}
      </Modal>

      {admin && (
        <Modal
          open={kindsOpen}
          onClose={() => setKindsOpen(false)}
          title="Video kinds"
          description="Members choose one of these kinds when they upload a video."
        >
          <ExperienceKindsPanel kinds={kindRows} onClose={() => setKindsOpen(false)} />
        </Modal>
      )}
    </>
  );
}
