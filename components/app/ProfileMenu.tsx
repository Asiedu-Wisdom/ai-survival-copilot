"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu } from "@base-ui/react/menu";
import { LogInIcon, LogOutIcon, SettingsIcon, ShieldCheckIcon, UserRoundIcon } from "lucide-react";
import { useLang } from "@/lib/useLang";
import { useUser } from "@/lib/useUser";
import { avatarUrl, displayName, initial } from "@/lib/userName";
import { cn } from "@/lib/utils";
import { COPY } from "./shell.copy";

/** Where Settings lives. Sign out opens its sign-out section, so the "clear this device" choice is kept. */
export const SETTINGS_HREF = "/account";

/** Round icon: the Google picture, else the first letter of the name, else a generic person. */
export function UserAvatar({ size = "size-9", className }: { size?: string; className?: string }) {
  const { user } = useUser();
  const pic = avatarUrl(user);
  const letter = initial(user);
  if (pic)
    // Plain <img>: Google avatars come from many hosts; no next/image config needed.
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={pic} alt="" referrerPolicy="no-referrer" className={cn(size, "shrink-0 rounded-full object-cover", className)} />;
  return (
    <span aria-hidden className={cn(size, "flex shrink-0 items-center justify-center rounded-full text-sm font-semibold", letter ? "bg-brand text-brand-foreground" : "bg-muted text-muted-foreground", className)}>
      {letter || <UserRoundIcon className="size-[55%]" />}
    </span>
  );
}

const item = "flex min-h-11 cursor-default items-center gap-3 rounded-lg px-3 text-sm font-medium outline-none select-none data-highlighted:bg-muted";

/** The profile icon in the top bar and the menu it opens. Works for guests too. */
export function ProfileMenu({ className }: { className?: string }) {
  const [lang] = useLang();
  const t = COPY[lang].menu;
  const pathname = usePathname();
  const { user, enabled } = useUser();
  const name = displayName(user);
  return (
    <Menu.Root>
      <Menu.Trigger
        aria-label={user ? t.openNamed(name) : t.open}
        className={cn("inline-flex size-11 shrink-0 items-center justify-center rounded-full outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 data-popup-open:bg-muted", className)}
      >
        <UserAvatar />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner side="bottom" align="end" sideOffset={6} className="z-50 outline-none">
          <Menu.Popup className="w-72 origin-(--transform-origin) rounded-2xl border border-border bg-popover p-1.5 text-popover-foreground shadow-xl outline-none transition-[opacity,scale] duration-150 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0 motion-reduce:transition-none">
            <div className="flex items-center gap-3 px-3 py-2.5">
              <UserAvatar size="size-10" />
              <div className="flex min-w-0 flex-col">
                {user ? (
                  <>
                    <span className="truncate text-sm font-semibold">{name}</span>
                    {user.email && user.email !== name && <span className="truncate text-xs text-muted-foreground">{user.email}</span>}
                  </>
                ) : (
                  <>
                    <span className="text-sm font-semibold">{t.notSignedIn}</span>
                    <span className="text-xs text-muted-foreground">{t.guestHint}</span>
                  </>
                )}
              </div>
            </div>
            <Menu.Separator className="my-1 h-px bg-border" />
            <Menu.LinkItem closeOnClick render={<Link href="/profile" />} className={item}>
              <UserRoundIcon aria-hidden className="size-4 text-muted-foreground" />{t.profile}
            </Menu.LinkItem>
            <Menu.LinkItem closeOnClick render={<Link href={SETTINGS_HREF} />} className={item}>
              <SettingsIcon aria-hidden className="size-4 text-muted-foreground" />{t.settings}
            </Menu.LinkItem>
            <Menu.LinkItem closeOnClick render={<Link href="/privacy" />} className={item}>
              <ShieldCheckIcon aria-hidden className="size-4 text-muted-foreground" />{t.privacy}
            </Menu.LinkItem>
            {enabled && (
              <>
                <Menu.Separator className="my-1 h-px bg-border" />
                {user ? (
                  <Menu.LinkItem closeOnClick render={<Link href={`${SETTINGS_HREF}#sign-out`} />} className={item}>
                    <LogOutIcon aria-hidden className="size-4 text-muted-foreground" />{t.signOut}
                  </Menu.LinkItem>
                ) : (
                  <Menu.LinkItem closeOnClick render={<Link href={`/login?next=${encodeURIComponent(pathname)}`} />} className={item}>
                    <LogInIcon aria-hidden className="size-4 text-muted-foreground" />{t.signIn}
                  </Menu.LinkItem>
                )}
              </>
            )}
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}
