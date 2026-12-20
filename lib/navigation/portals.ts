export type PortalRole =
  | "admin"
  | "principal"
  | "teacher"
  | "accountant"
  | "student"
  | "guardian";

export interface PortalMeta {
  role: PortalRole;
  label: string;
  href: string;
  subtitle: string;
  badge: string;
}

export const PORTALS: PortalMeta[] = [
  { role: "admin", label: "Admin", href: "/admin", subtitle: "Site & server settings", badge: "ADM" },
  { role: "principal", label: "Principal", href: "/principal", subtitle: "Full school control", badge: "PRI" },
  { role: "teacher", label: "Teacher", href: "/teacher", subtitle: "Attendance & marks", badge: "TCH" },
  { role: "accountant", label: "Accountant", href: "/accountant", subtitle: "Fees & receipts", badge: "ACC" },
  { role: "student", label: "Student", href: "/student", subtitle: "Results & notices", badge: "STU" },
  { role: "guardian", label: "Guardian", href: "/guardian", subtitle: "Linked children", badge: "GUA" },
];
