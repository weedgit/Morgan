import { commentBodyParts } from "@/lib/mentions";

export function CommentBody({ body, names }: { body: string; names: string[] }) {
  const parts = commentBodyParts(body, names);
  return (
    <p className="mt-1.5 whitespace-pre-wrap text-xs leading-relaxed text-slate-800">
      {parts.map((part, index) =>
        part.mention ? (
          <span key={index} className="font-semibold text-brand">
            {part.text}
          </span>
        ) : (
          <span key={index}>{part.text}</span>
        ),
      )}
    </p>
  );
}
