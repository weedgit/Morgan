export function NewMark({ size = "md" }: { size?: "sm" | "md" }) {
  return (
    <img
      src="/new.png"
      alt=""
      className={
        size === "sm"
          ? "pointer-events-none absolute top-0 left-0 z-30 w-10 -translate-x-[3.5%] -translate-y-[4.5%] select-none"
          : "pointer-events-none absolute top-0 left-0 z-30 w-14 -translate-x-[3.5%] -translate-y-[4.5%] select-none"
      }
    />
  );
}