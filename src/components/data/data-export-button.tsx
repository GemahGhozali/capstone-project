import { cn } from "cn";
import { IconDownload } from "@tabler/icons-react";
import { buttonVariants } from "@/components/ui/button";

interface DataExportButtonProps {
  href: string;
  label?: string;
  className?: string;
}

export function DataExportButton({ href, label = "Export Excel", className }: DataExportButtonProps) {
  return (
    <a href={href} className={cn(buttonVariants({ variant: "outline" }), className)}>
      <span>{label}</span>
      <IconDownload data-icon="inline-end" />
    </a>
  );
}
