"use client";

import Link from "next/link";

import { cn } from "cn";
import { useState } from "react";
import { IconChevronDown } from "@tabler/icons-react";
import { SidebarMenuItem as SidebarMenuItemType } from "./dashboard-sidebar-menus";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { SidebarMenuButton, SidebarMenuItem, SidebarMenuSub, SidebarMenuSubButton, SidebarMenuSubItem, useSidebar } from "@/components/ui/sidebar";

interface CollapsibleSidebarMenuProps {
  item: SidebarMenuItemType;
  activeSidebarMenu?: string;
  onClick: () => void;
}

export function CollapsibleSidebarMenu({ item, activeSidebarMenu, onClick }: CollapsibleSidebarMenuProps) {
  const { state, setOpen } = useSidebar();
  const [isOpen, setIsOpen] = useState(false);

  const isCollapsed = state === "collapsed";

  const handleClick = () => {
    if (isCollapsed) {
      setOpen(true);
      setIsOpen(true);
      return;
    }

    setIsOpen((prev) => !prev);
  };

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen}>
      <SidebarMenuItem>
        <CollapsibleTrigger
          render={(_props, { open }) => {
            const hasActiveChild = item.children?.some((child) => child.url === activeSidebarMenu) ?? false;
            const isSubmenuClosed = !open;
            const isParentActive = hasActiveChild && (isSubmenuClosed || isCollapsed);

            return (
              <SidebarMenuButton {..._props} tooltip={item.title} isActive={isParentActive} onClick={handleClick}>
                {item.icon}
                <span className={cn("truncate duration-150", isCollapsed && "invisible")}>{item.title}</span>
                <IconChevronDown
                  className={cn("ml-auto transition-transform duration-150 ease-linear", open && "rotate-180", isCollapsed && "invisible")}
                />
              </SidebarMenuButton>
            );
          }}
        />
        <CollapsibleContent>
          <SidebarMenuSub>
            {item?.children?.map((child) => (
              <SidebarMenuSubItem key={child.url}>
                <SidebarMenuSubButton
                  isActive={child.url === activeSidebarMenu}
                  onClick={onClick}
                  render={
                    <Link href={child.url}>
                      {child.icon}
                      <span>{child.title}</span>
                    </Link>
                  }
                />
              </SidebarMenuSubItem>
            ))}
          </SidebarMenuSub>
        </CollapsibleContent>
      </SidebarMenuItem>
    </Collapsible>
  );
}
