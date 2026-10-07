"use client";

import { useEffect, useMemo, useState } from "react";
import { Modal } from "@/components/modal";
import { Avatar, Badge } from "@/components/ui";
import { fileUrl } from "@/lib/constants";
import { ExperienceCard } from "./experience-card";

export type ExperienceVideoItem = {
  id: number;
  title: string;
  videoPath: string;
  createdAt: string;
  kind: { name: string };
  user: { name: string; avatar: string | null };
  fresh?: boolean;
};

export function ExperienceVideoGrid({
  items,
  initialPlayId,
}: {
  items: ExperienceVideoItem[];
  initialPlayId?: number | null;
}) {
  const [playId, setPlayId] = useState<number | null>(initialPlayId ?? null);

  const playing = useMemo(() => items.find((i) => i.id === playId) ?? null, [items, playId]);

  useEffect(() => {
    if (initialPlayId) setPlayId(initialPlayId);
  }, [initialPlayId]);

  function openVideo(id: number) {
    setPlayId(id);
    const url = new URL(window.location.href);
    url.searchParams.set("play", String(id));
    window.history.replaceState(null, "", url.pathname + url.search);
  }

  function closeVideo() {
    setPlayId(null);
    const url = new URL(window.location.href);
    url.searchParams.delete("play");
    const q = url.searchParams.toString();
    window.history.replaceState(null, "", q ? `${url.pathname}?${q}` : url.pathname);
  }

  return (
    <>
      <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7">
        {items.map((e) => (
          <ExperienceCard
            key={e.id}
            experience={e}
            onOpen={() => openVideo(e.id)}
          />
        ))}
      </div>

      <Modal
        open={playing != null}
        onClose={closeVideo}
        title={playing?.title ?? "Video"}
        wide
        description={
          playing ? (
            <span className="flex flex-wrap items-center gap-2">
              <Badge tone="indigo">{playing.kind.name}</Badge>
              <Avatar name={playing.user.name} avatar={playing.user.avatar} size={20} />
              {playing.user.name} · {new Date(playing.createdAt).toLocaleString()}
            </span>
          ) : undefined
        }
      >
        {playing && (
          <video
            key={playing.id}
            controls
            autoPlay
            playsInline
            preload="metadata"
            className="aspect-video w-full rounded-md bg-black"
            src={fileUrl(playing.videoPath)}
          />
        )}
      </Modal>
    </>
  );
}
