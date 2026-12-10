import "server-only";
import { redirect } from "next/navigation";
import { getViewer } from "@/auth";

// Pages render in parallel with layouts, so every admin page checks the session itself too.
export async function requireViewer() {
  const viewer = await getViewer();
  if (!viewer) redirect("/admin/login");
  return viewer;
}
