import { redirect } from "next/navigation";

// O painel mudou para /admin (login com Google).
export default function Interno() {
  redirect("/admin");
}
