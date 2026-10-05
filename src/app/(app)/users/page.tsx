import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { Card } from "@/components/ui";
import { AllowedIpsPanel } from "./allowed-ips-panel";
import { AddUserButton, UserDialogProvider } from "./users-modals";
import { UsersTable } from "./users-table";
import { UsersPagination } from "./users-pagination";

const PAGE_SIZE = 10;

function toRow(u: {
  id: number;
  name: string;
  role: string;
  birthday: string | null;
  active: boolean;
  avatar: string | null;
}) {
  return {
    id: u.id,
    name: u.name,
    role: u.role,
    birthday: u.birthday,
    active: u.active,
    avatar: u.avatar,
  };
}

export default async function UsersPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const admin = await requireAdmin();
  const sp = await searchParams;
  const users = await prisma.user.findMany({ orderBy: [{ role: "asc" }, { name: "asc" }] });

  const rows = users.map(toRow);
  const total = rows.length;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  let page = Math.max(1, Number(sp.page || 1) || 1);
  if (page > pages) page = pages;
  const skip = (page - 1) * PAGE_SIZE;
  const pageRows = rows.slice(skip, skip + PAGE_SIZE);

  return (
    <UserDialogProvider users={rows} adminId={admin.id}>
      <div className="grid gap-6 xl:grid-cols-2 xl:items-start">
        <Card title={`Members (${total})`} bodyClassName="p-0" actions={<AddUserButton />}>
          <UsersTable users={pageRows} adminId={admin.id} indexOffset={skip} />
          <UsersPagination page={page} pages={pages} total={total} pageSize={PAGE_SIZE} />
        </Card>
        <AllowedIpsPanel />
      </div>
    </UserDialogProvider>
  );
}
