"use client";

import { useEffect, useRef, useState } from "react";
import { NewMark } from "@/components/new-mark";
import { Avatar } from "@/components/ui";
import { fileUrl } from "@/lib/constants";

type ExperienceCardProps = {
  experience: {
    id: number;
    title: string;
    videoPath: string;
    createdAt: string;
    kind: { name: string };
    user: { name: string; avatar: string | null };
    fresh?: boolean;
  };
  onOpen: () => void;
};

function PlayIcon() {
  return (
    <svg className="size-8 text-white drop-shadow-md" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M8 5.14v13.72a1 1 0 0 0 1.5.86l10.04-6.86a1 1 0 0 0 0-1.72L9.5 4.28A1 1 0 0 0 8 5.14z" />
    </svg>
  );
}

let activePreviewVideo: HTMLVideoElement | null = null;

function stopOtherPreviews(current: HTMLVideoElement) {
  if (activePreviewVideo && activePreviewVideo !== current) {
    activePreviewVideo.muted = true;
    activePreviewVideo.loop = false;
    activePreviewVideo.pause();
  }
}

export function ExperienceCard({ experience: e, onOpen }: ExperienceCardProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [thumbHover, setThumbHover] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    function showFrame() {
      seekPreviewFrame();
    }

    video.addEventListener("loadeddata", showFrame);
    if (video.readyState >= 2) showFrame();
    return () => video.removeEventListener("loadeddata", showFrame);
  }, [e.videoPath]);

  function seekPreviewFrame() {
    const video = videoRef.current;
    if (!video) return;
    try {
      if (video.duration > 0.15) video.currentTime = 0.1;
    } catch {
      /* ignore */
    }
  }

  async function onPreviewEnter() {
    setThumbHover(true);
    const video = videoRef.current;
    if (!video) return;
    video.loop = true;
    video.volume = 1;
    video.muted = false;
    stopOtherPreviews(video);
    try {
      await video.play();
      activePreviewVideo = video;
    } catch {
      video.muted = true;
      void video.play().catch(() => {});
      activePreviewVideo = video;
    }
  }

  function onPreviewLeave() {
    setThumbHover(false);
    const video = videoRef.current;
    if (!video) return;
    video.loop = false;
    video.muted = true;
    video.pause();
    seekPreviewFrame();
    if (activePreviewVideo === video) activePreviewVideo = null;
  }

  return (
    <button
      type="button"
      onClick={onOpen}
      className="group flex w-full cursor-pointer flex-col overflow-hidden rounded-md border border-neutral-200 bg-white text-left shadow-sm transition hover:border-neutral-300 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
    >
      <div
        className="relative aspect-video w-full overflow-hidden bg-neutral-900"
        onMouseEnter={onPreviewEnter}
        onMouseLeave={onPreviewLeave}
      >
        <video
          ref={videoRef}
          className="absolute inset-0 h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]"
          src={fileUrl(e.videoPath)}
          muted
          playsInline
          preload="metadata"
          aria-hidden
          tabIndex={-1}
        />
        {e.fresh ? <NewMark /> : null}
        <div
          className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/25"
          aria-hidden
        />
        <span className={`absolute top-1.5 max-w-[calc(100%-0.75rem)] truncate rounded bg-black/55 px-1.5 py-px text-[10px] font-medium text-white backdrop-blur-sm ${e.fresh ? "left-12" : "left-1.5"}`}>
          {e.kind.name}
        </span>
        <div
          className={`absolute inset-0 flex items-center justify-center transition duration-200 ${thumbHover ? "pointer-events-none opacity-0" : "bg-black/0 group-hover:bg-black/15"}`}
          aria-hidden
        >
          <div className="flex size-10 items-center justify-center rounded-full bg-black/45 opacity-90 shadow-lg backdrop-blur-sm transition group-hover:scale-105 group-hover:bg-black/55">
            <PlayIcon />
          </div>
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-1 p-2">
        <h3 className="line-clamp-2 text-xs font-semibold leading-snug text-slate-900 group-hover:text-brand">
          {e.title}
        </h3>
        <div className="mt-auto flex items-center gap-1.5 text-[10px] text-slate-500">
          <Avatar name={e.user.name} avatar={e.user.avatar} size={18} />
          <span className="min-w-0 truncate">
            {e.user.name} · {new Date(e.createdAt).toLocaleDateString()}
          </span>
        </div>
      </div>
    </button>
  );
}
