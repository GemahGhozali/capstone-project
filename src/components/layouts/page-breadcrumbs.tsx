"use client";

import Link from "next/link";

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbEllipsis,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";

import { Button } from "../ui/button";
import { Fragment } from "react";
import { roleSidebarMenus } from "./dashboard-sidebar-menus";
import { useParams, usePathname } from "next/navigation";
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuTrigger } from "../ui/dropdown-menu";

export function PageBreadcrumbs() {
  const params = useParams();
  const pathname = usePathname();

  const breadcrumbItems = buildBreadcrumbs(pathname, params);

  const currentPage = breadcrumbItems.at(-1);
  const collapsedBreadcrumbItems = breadcrumbItems.slice(0, -1);

  return (
    <>
      {/* Mobile Breadcrumbs */}
      <Breadcrumb className="md:hidden">
        <BreadcrumbList>
          {collapsedBreadcrumbItems.length > 0 && (
            <Fragment>
              <BreadcrumbItem>
                <DropdownMenu>
                  <DropdownMenuTrigger
                    render={
                      <Button size="icon" variant="ghost">
                        <BreadcrumbEllipsis />
                      </Button>
                    }
                  />
                  <DropdownMenuContent className="w-fit">
                    <DropdownMenuGroup>
                      {collapsedBreadcrumbItems.map((item) => (
                        <DropdownMenuItem key={item.title}>
                          <Link href={item.url}>{item.title}</Link>
                        </DropdownMenuItem>
                      ))}
                    </DropdownMenuGroup>
                  </DropdownMenuContent>
                </DropdownMenu>
              </BreadcrumbItem>
              <BreadcrumbSeparator className="mr-2" />
            </Fragment>
          )}
          <BreadcrumbItem>
            <BreadcrumbPage>{currentPage?.title}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      {/* Desktop Breadcrumbs */}
      <Breadcrumb className="max-md:hidden">
        <BreadcrumbList>
          {breadcrumbItems.map((item, index) => {
            const isLast = index === breadcrumbItems.length - 1;
            return (
              <Fragment key={index}>
                <BreadcrumbItem>
                  {isLast ? <BreadcrumbPage>{item.title}</BreadcrumbPage> : <BreadcrumbLink render={<Link href={item.url}>{item.title}</Link>} />}
                </BreadcrumbItem>
                {!isLast && <BreadcrumbSeparator />}
              </Fragment>
            );
          })}
        </BreadcrumbList>
      </Breadcrumb>
    </>
  );
}

export type BreadcrumbItemData = {
  url: string;
  title: string;
};

type RouteParams = Record<string, string | string[] | undefined>;

function extractSidebarLabelEntries(menus: typeof roleSidebarMenus): Array<readonly [string, string]> {
  const menuGroupsList = Object.values(menus);
  const allGroups = menuGroupsList.flat();
  const allMenuItems = allGroups.flatMap((group) => group.items);

  return allMenuItems.map((item) => [item.url, item.title] as const);
}

const sidebarLabelEntries = extractSidebarLabelEntries(roleSidebarMenus);
const sidebarLabels = new Map<string, string>(sidebarLabelEntries);

function humanizeSegment(segment: string): string {
  const words = segment.split("-").filter(Boolean);
  const capitalizedWords = words.map((word) => word.charAt(0).toUpperCase() + word.slice(1));
  return capitalizedWords.join(" ");
}

function decodeSegment(segment: string): string {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

function collectDynamicParamValues(params: RouteParams): Set<string> {
  const rawValues = Object.values(params);

  const flattenedValues = rawValues.flatMap((value) => {
    if (Array.isArray(value)) return value;
    if (value) return [value];
    return [];
  });

  const decodedValues = flattenedValues.map(decodeSegment);

  return new Set(decodedValues);
}

export function buildBreadcrumbs(pathname: string, params: RouteParams): BreadcrumbItemData[] {
  const pathSegments = pathname.split("/").filter(Boolean);
  const dynamicParamValues = collectDynamicParamValues(params);

  const breadcrumbs: BreadcrumbItemData[] = pathSegments.flatMap((segment, index) => {
    const decodedSegment = decodeSegment(segment);
    const isDynamicSegment = dynamicParamValues.has(decodedSegment);

    if (isDynamicSegment) return [];

    const prefixSegments = pathSegments.slice(0, index + 1);
    const breadcrumbUrl = `/${prefixSegments.join("/")}`;
    const matchedSidebarTitle = sidebarLabels.get(breadcrumbUrl);
    const breadcrumbTitle = matchedSidebarTitle ?? humanizeSegment(segment);

    const breadcrumbItem: BreadcrumbItemData = {
      url: breadcrumbUrl,
      title: breadcrumbTitle,
    };

    return [breadcrumbItem];
  });

  return breadcrumbs;
}
