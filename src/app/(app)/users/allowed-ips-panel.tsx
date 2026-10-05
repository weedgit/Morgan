import { getClientIp, isLocalIp } from "@/lib/ip";
import { prisma } from "@/lib/db";
import { ConfirmButton } from "@/components/forms";
import { Alert, Badge, Card, EmptyState, TableIndexCell, TableIndexHeader } from "@/components/ui";
import { AddIpButton, AllowedIpDialogProvider } from "./allowed-ips-modals";
import { removeIp } from "./ip-actions";

export async function AllowedIpsPanel() {
  const [ips, myIp] = await Promise.all([prisma.allowedIp.findMany({ orderBy: { ip: "asc" } }), getClientIp()]);
  const myIpListed = isLocalIp(myIp) || ips.some((i) => i.ip === myIp);

  return (
    <AllowedIpDialogProvider myIp={myIp}>
      <div className="space-y-4">
        {ips.length > 0 && !myIpListed && (
          <Alert tone="error">Your current IP ({myIp}) is not in the list. You will be signed out on your next page load.</Alert>
        )}

        <Card title={`Allowed IPs (${ips.length})`} bodyClassName="p-0" actions={<AddIpButton />}>
          {ips.length === 0 ? (
            <EmptyState>No IPs yet.</EmptyState>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <TableIndexHeader />
                  <th>IP address</th>
                  <th>Note</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {ips.map((i, idx) => (
                  <tr key={i.id}>
                    <TableIndexCell n={idx + 1} />
                    <td className="font-mono">
                      {i.ip} {i.ip === myIp && <Badge tone="emerald">You</Badge>}
                    </td>
                    <td>{i.note || "—"}</td>
                    <td className="text-right">
                      <form action={removeIp.bind(null, i.id)}>
                        <ConfirmButton message={`Remove ${i.ip}?`}>Remove</ConfirmButton>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>
      </div>
    </AllowedIpDialogProvider>
  );
}
