import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { Alert, Card, PageHeader } from "@/components/ui";
import { createExperience } from "../actions";
import { ExperienceForm } from "./experience-form";

export default async function NewExperiencePage() {
  await requireUser();
  const kinds = await prisma.experienceKind.findMany({ orderBy: { name: "asc" } });

  return (
    <>
      <PageHeader title="Upload videos" />
      <Card className="max-w-3xl">
        {kinds.length === 0 ? (
          <Alert tone="info">The admin has not added any kinds yet. Ask the admin to add kinds first.</Alert>
        ) : (
          <ExperienceForm kinds={kinds} action={createExperience} />
        )}
      </Card>
    </>
  );
}
