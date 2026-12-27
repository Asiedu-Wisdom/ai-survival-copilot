import { redirect } from "next/navigation";

/** The account page moved into Settings. Old links (and /login?next=/account) land there. */
export default function AccountPage() {
  redirect("/settings");
}
