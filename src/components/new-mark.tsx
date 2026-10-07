export function NewMark({ size = "md" }: { size?: "sm" | "md" }) {
  return (
    <img
      src="/new.png"
      alt=""
      className={
        size === "sm"
          ? "pointer-events-none absolute top-0 left-0 z-30 w-10 select-none"
          : "pointer-events-none absolute top-0 left-0 z-30 w-14 select-none"
      }
    />
  );
}