"use client";

import Link from "next/link";
import { useState } from "react";
import { UserProfile } from "@/components/layouts/user-profile";
import { SidebarLogo } from "./sidebar-logo";
import { SessionPayload } from "@/libs/session";
import { UserProfileSheet } from "@/components/layouts/user-profile-sheet";
import { AuthenticatedUserData } from "@/features/auth/types";
import { CollapsibleSidebarMenu } from "./collapsible-sidebar-menu";
import { useSelectedLayoutSegments } from "next/navigation";
import { getActiveSidebarMenu, roleSidebarMenus } from "./dashboard-sidebar-menus";
import { Sidebar, SidebarContent, SidebarFooter, SidebarHeader, SidebarRail, useSidebar } from "@/components/ui/sidebar";
import { SidebarGroup, SidebarGroupLabel, SidebarMenu, SidebarMenuButton, SidebarMenuItem } from "@/components/ui/sidebar";

interface DashboardSidebarProps {
  session: SessionPayload;
  user: AuthenticatedUserData;
}

export function DashboardSidebar({ session, user }: DashboardSidebarProps) {
  const segments = useSelectedLayoutSegments();
  const sidebarMenus = roleSidebarMenus[session.currentRole];
  const activeSidebarMenu = getActiveSidebarMenu(segments, sidebarMenus);

  const { isMobile, setOpenMobile } = useSidebar();

  const [isProfileSheetOpen, setProfileSheetOpen] = useState(false);

  const openProfileSheet = () => {
    setProfileSheetOpen(true);
    if (isMobile) setOpenMobile(false);
  };

  const handleClickSidebarMenu = () => {
    if (isMobile) {
      setOpenMobile(false);
    }
  };

  return (
    <>
      <Sidebar collapsible="icon">
        <SidebarHeader className="border-b">
          <SidebarLogo session={session} />
        </SidebarHeader>
        <SidebarContent>
          {sidebarMenus.map((group, index) => (
            <SidebarGroup key={index}>
              {group.label && <SidebarGroupLabel>{group.label}</SidebarGroupLabel>}
              <SidebarMenu>
                {group.items.map((item) => {
                  const hasChildren = item.children && item.children.length > 0;

                  if (hasChildren) {
                    return (
                      <CollapsibleSidebarMenu
                        item={item}
                        key={item.title}
                        activeSidebarMenu={activeSidebarMenu}
                        onClick={handleClickSidebarMenu}
                      />
                    );
                  }

                  return (
                    <SidebarMenuItem key={item.title}>
                      <SidebarMenuButton
                        tooltip={item.title}
                        isActive={item.url === activeSidebarMenu}
                        render={
                          <Link href={item.url} onClick={handleClickSidebarMenu}>
                            {item.icon}
                            <span>{item.title}</span>
                          </Link>
                        }
                      />
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroup>
          ))}
        </SidebarContent>
        <SidebarFooter>
          <UserProfile session={session} user={user} onOpenProfile={openProfileSheet} />
        </SidebarFooter>
        <SidebarRail />
      </Sidebar>
      <UserProfileSheet user={user} open={isProfileSheetOpen} onOpenChange={setProfileSheetOpen} />
    </>
  );
}
