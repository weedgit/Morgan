import { AutoSubmitDate, AutoSubmitSelect } from "@/components/forms";

type UserOption = { id: number; name: string };

const filterControl =
  "input h-8! shrink-0 cursor-pointer rounded-md! border-slate-300! bg-white! px-2.5! py-0! text-sm! leading-[30px]! text-slate-700! shadow-sm";

const chevron =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20' fill='none' stroke='%2364748b' stroke-width='1.75' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M6 8l4 4 4-4'/%3E%3C/svg%3E\")";

export function EnglishListFilters({
  tab,
  users,
  userId,
  date,
  q,
  showUserFilter,
}: {
  tab: "words" | "sentences";
  users: UserOption[];
  userId: number | null;
  date: string | null;
  q: string | null;
  showUserFilter: boolean;
}) {
  return (
    <form method="get" className="flex flex-row flex-nowrap items-center justify-center gap-2">
      <input type="hidden" name="tab" value={tab} />
      {q ? <input type="hidden" name="q" value={q} /> : null}
      {showUserFilter && (
        <AutoSubmitSelect
          name="user"
          defaultValue={userId ?? ""}
          className={`${filterControl} w-36! appearance-none! bg-size-[14px] bg-position-[right_0.45rem_center] bg-no-repeat pr-7!`}
          style={{ backgroundImage: chevron }}
          aria-label="User"
        >
          <option value="">All users</option>
          {users.map((u) => (
            <option key={u.id} value={u.id}>
              {u.name}
            </option>
          ))}
        </AutoSubmitSelect>
      )}
      <AutoSubmitDate
        name="date"
        defaultValue={date ?? ""}
        className={`${filterControl} w-auto! [&::-webkit-calendar-picker-indicator]:ml-1 [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-datetime-edit]:p-0`}
        aria-label="Date"
      />
    </form>
  );
}
