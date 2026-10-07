export function NewMark({ size = "md" }: { size?: "sm" | "md" }) {
  return (
    <span
      className={
        size === "sm"
          ? "pointer-events-none absolute top-0 left-0 z-30 w-10"
          : "pointer-events-none absolute top-0 left-0 z-30 w-14"
      }
      aria-hidden
    >
      <span className="absolute top-0 left-0 aspect-square w-[22%] bg-[#ee070d]" />
      <img src="/new.png?v=2" alt="" className="relative block w-full select-none" />
    </span>
  );
}