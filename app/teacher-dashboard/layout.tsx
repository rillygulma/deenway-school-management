import { requireRole } from "@/lib/auth";

export default async function TeacherLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  await requireRole(["teacher"]);

  return <>{children}</>;
}