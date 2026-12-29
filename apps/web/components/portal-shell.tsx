"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

import { AppModal, AppShell, AppShellNavItem, Button, Person, RiderScene } from "@9ja-doorstep/shared-ui";
import {
  ArchiveIcon,
  ClockCounterClockwiseIcon,
  GearSixIcon,
  HandCoinsIcon,
  type Icon,
  KeyIcon,
  MapTrifoldIcon,
  MopedIcon,
  PackageIcon,
  SignOutIcon,
  SquaresFourIcon,
  UsersThreeIcon,
} from "@phosphor-icons/react";

import { logout } from "@/actions/session";
import { useAction } from "@/hooks/use-action";
import { forgetDevice } from "@/lib/offline";
import { ROLE_HOME, type Role } from "@/lib/status";

const STAFF_NAV = [
  { href: "/staff", label: "Board", icon: SquaresFourIcon },
  { href: "/staff/riders", label: "Riders", icon: MopedIcon },
  { href: "/staff/map", label: "Live map", icon: MapTrifoldIcon },
  { href: "/staff/stock", label: "Stock", icon: ArchiveIcon },
  { href: "/staff/settlements", label: "Settlements", icon: HandCoinsIcon },
];

const NAV: Record<Role, { href: string; label: string; icon: Icon }[]> = {
  admin: [
    ...STAFF_NAV,
    { href: "/staff/people", label: "People", icon: UsersThreeIcon },
    { href: "/staff/settings", label: "Settings", icon: GearSixIcon },
    { href: "/staff/settings/api-keys", label: "API keys", icon: KeyIcon },
  ],
  staff: STAFF_NAV,
  rider: [
    { href: "/rider", label: "Today", icon: MopedIcon },
    { href: "/rider/history", label: "History", icon: ClockCounterClockwiseIcon },
  ],
  merchant: [
    { href: "/merchant/orders", label: "Orders", icon: PackageIcon },
    { href: "/merchant/stock", label: "Stock", icon: ArchiveIcon },
    { href: "/merchant/settlements", label: "Settlements", icon: HandCoinsIcon },
    { href: "/merchant/developers", label: "Developers", icon: KeyIcon },
  ],
};

type PortalShellProps = { role: Role; name: string; image: string | null; children: React.ReactNode };

export function PortalShell({ role, name, image, children }: PortalShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const signOut = useAction(logout, {
    onSuccess: async () => {
      await forgetDevice();
      router.replace("/login");
    },
  });

  return (
    <AppShell
      brand={
        <Link href={ROLE_HOME[role]} className="flex items-center gap-2 overflow-hidden">
          <RiderScene mark still aria-hidden className="size-8 shrink-0" />
          <span className="truncate font-display text-2xl group-data-[collapsible=icon]:hidden">9ja Doorstep</span>
        </Link>
      }
      nav={NAV[role].map(({ href, label, icon }) => (
        <AppShellNavItem key={href} icon={icon} label={label} active={pathname === href} link={<Link href={href} />} />
      ))}
      footer={
        <div className="flex items-center gap-2 group-data-[collapsible=icon]:flex-col">
          <Person
            name={name}
            image={image}
            description={<span className="capitalize">{role}</span>}
            className="flex-1 group-data-[collapsible=icon]:[&>div]:hidden"
          />
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Sign out"
            loading={signOut.isPending}
            onClick={() =>
              AppModal.open({
                title: "Sign out?",
                description: "You'll need your email and password to get back in.",
                content: null,
                size: "small",
                secondaryButton: { children: "Stay" },
                primaryButton: {
                  children: "Sign out",
                  variant: "destructive",
                  onClick: () => signOut.mutate(undefined),
                },
              })
            }
          >
            <SignOutIcon />
          </Button>
        </div>
      }
    >
      {children}
    </AppShell>
  );
}
