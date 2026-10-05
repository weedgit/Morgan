import { redirect } from "next/navigation";

export default function AllowedIpsRedirectPage() {
  redirect("/users");
}
