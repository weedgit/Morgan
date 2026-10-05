import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";

export default async function GradeExamPage() {
  await requireUser();
  redirect("/study/exams");
}
