import type { DailyFieldValues } from "./daily-fields-form";
import { DailyFieldsForm } from "./daily-fields-form";

export async function DailyFields({ values }: { values: DailyFieldValues }) {
  return <DailyFieldsForm values={values} />;
}
