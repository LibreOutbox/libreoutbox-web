"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { SETTINGS_ITEMS } from "@/config/settings-navigation";
import { usePermissions } from "@/lib/auth/use-current-workspace";
import { cn } from "@/lib/utils";

/** Secondary navigation for workspace settings; entries the role cannot use are hidden. */
export function SettingsNav() {
  const pathname = usePathname();
  const { can } = usePermissions();

  return (
    <nav aria-label="Settings" className="-mx-1 mb-6 flex gap-1 overflow-x-auto border-b">
      {SETTINGS_ITEMS.filter((item) => can(item.permission)).map((item) => {
        const active = pathname === item.href;

        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "-mb-px inline-flex min-h-10 items-center border-b-2 px-3 py-2 text-sm whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground",
              active ? "border-brand font-medium text-foreground" : "border-transparent",
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
