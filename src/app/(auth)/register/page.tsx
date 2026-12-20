import { redirect } from "next/navigation";

// Registration is invitation only. Old links land on the join page.
export default function RegisterPage() {
  redirect("/join");
}
