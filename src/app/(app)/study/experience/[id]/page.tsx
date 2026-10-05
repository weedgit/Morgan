import { redirect } from "next/navigation";

export default async function ExperienceDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  redirect(`/study/experience?play=${id}`);
}
