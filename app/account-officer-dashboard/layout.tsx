import { requireRole } from "@/lib/auth";

export default async function AccountOfficerLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  await requireRole(["account-officer"]);

  return <>{children}</>;
}