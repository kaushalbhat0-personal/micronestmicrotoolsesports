import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/admin-shell";
import {
  AdminDeferredNotice,
  AdminForbidden,
  AdminSignInPrompt,
} from "@/components/admin/admin-states";
import { gateAdminPage } from "../_lib/gate";

export const metadata: Metadata = {
  title: "Settings",
};

export default async function AdminSettingsPage() {
  const gate = await gateAdminPage();
  if (gate.status === "unauthenticated") {
    return (
      <AdminShell title="Settings" description="Platform administration settings.">
        <AdminSignInPrompt />
      </AdminShell>
    );
  }
  if (gate.status === "forbidden") {
    return (
      <AdminShell title="Settings" description="Platform administration settings.">
        <AdminForbidden />
      </AdminShell>
    );
  }

  return (
    <AdminShell
      title="Settings"
      description="Privileged platform configuration. Only capabilities with an approved authorization boundary are available."
    >
      <AdminDeferredNotice
        title="Admin grants stay out of band"
        description="Creating, deleting or modifying platform_admins rows is not available in this Control Center. The permanent super-admin grant must remain untouched. Operator SQL remains the only grant path."
      />
      <AdminDeferredNotice
        title="No impersonation or account deletion"
        description="User impersonation, bulk account deletion and arbitrary role grants are intentionally unsupported."
      />
    </AdminShell>
  );
}
