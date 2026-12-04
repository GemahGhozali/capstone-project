import {
  IconBook,
  IconUsers,
  IconAward,
  IconBook2,
  IconMessage,
  IconBuildings,
  IconUserCircle,
  IconLayoutGrid,
  IconClipboardText,
  IconFileDescription,
  IconDeviceAnalytics,
  IconUserSquareRounded,
} from "@tabler/icons-react";

import { Role } from "@/types";

export type SidebarMenuItem = {
  url: string;
  title: string;
  icon?: React.JSX.Element;
  children?: SidebarMenuItem[];
};

export type SidebarMenuGroup = {
  label?: string;
  items: SidebarMenuItem[];
};

const mahasiswaSidebarMenus: SidebarMenuGroup[] = [
  {
    items: [
      {
        title: "Dashboard",
        url: "/mahasiswa",
        icon: <IconLayoutGrid />,
      },
      {
        title: "Kelola Tim",
        url: "/mahasiswa/kelola-tim",
        icon: <IconUsers />,
      },
      {
        title: "Upload Proposal",
        url: "/mahasiswa/upload-proposal",
        icon: <IconClipboardText />,
      },
      {
        title: "Upload Resume",
        url: "/mahasiswa/upload-resume",
        icon: <IconFileDescription />,
      },
      {
        title: "Catatan Bimbingan",
        url: "/mahasiswa/catatan-bimbingan",
        icon: <IconBook />,
      },
      {
        title: "Pengisian Kuesioner",
        url: "/mahasiswa/pengisian-kuesioner",
        icon: <IconMessage />,
      },
    ],
  },
];

const dosenCapstoneProjectSidebarMenus: SidebarMenuGroup[] = [
  {
    items: [
      {
        title: "Dashboard",
        url: "/dosen-capstone-project",
        icon: <IconLayoutGrid />,
      },
      {
        title: "Proposal Masuk",
        url: "/dosen-capstone-project/proposal-masuk",
        icon: <IconClipboardText />,
      },
    ],
  },
];

const dosenPembimbingSidebarMenus: SidebarMenuGroup[] = [
  {
    items: [
      {
        title: "Dashboard",
        url: "/dosen-pembimbing",
        icon: <IconLayoutGrid />,
      },
      {
        title: "Resume Masuk",
        url: "/dosen-pembimbing/resume-masuk",
        icon: <IconFileDescription />,
      },
      {
        title: "Bimbingan Mahasiswa",
        url: "/dosen-pembimbing/bimbingan-mahasiswa",
        icon: <IconBook />,
      },
    ],
  },
];

const kaprodiSidebarMenus: SidebarMenuGroup[] = [
  {
    label: "MENU UTAMA",
    items: [
      {
        title: "Dashboard",
        url: "/kaprodi",
        icon: <IconLayoutGrid />,
      },
      {
        title: "Monitoring Capstone",
        url: "/kaprodi/monitoring",
        icon: <IconDeviceAnalytics />,
      },
      {
        title: "Monitoring Bimbingan",
        url: "/kaprodi/monitoring-bimbingan",
        icon: <IconBook />,
      },
      {
        title: "Penilaian Mahasiswa",
        url: "/kaprodi/penilaian-mahasiswa",
        icon: <IconAward />,
      },
    ],
  },
  {
    label: "CAPSTONE PROJECT",
    items: [
      {
        title: "Daftar Tim",
        url: "/kaprodi/daftar-tim",
        icon: <IconUsers />,
      },
      {
        title: "Daftar Proposal",
        url: "/kaprodi/daftar-proposal",
        icon: <IconClipboardText />,
      },
      {
        title: "Daftar Resume",
        url: "/kaprodi/daftar-resume",
        icon: <IconFileDescription />,
      },
    ],
  },
  {
    label: "DATA MASTER",
    items: [
      {
        title: "Daftar Dosen",
        url: "/kaprodi/daftar-dosen",
        icon: <IconUserSquareRounded />,
      },
      {
        title: "Daftar Mahasiswa",
        url: "#",
        icon: <IconUserCircle />,
        children: [
          {
            title: "Semua Mahasiswa",
            url: "/kaprodi/daftar-mahasiswa",
          },
          {
            title: "Arsip Mahasiswa",
            url: "/kaprodi/arsip-mahasiswa",
          },
        ],
      },
      {
        title: "Daftar Kelas",
        url: "#",
        icon: <IconBook2 />,
        children: [
          {
            title: "Semua Kelas",
            url: "/kaprodi/daftar-kelas",
          },
          {
            title: "Arsip Kelas",
            url: "/kaprodi/arsip-kelas",
          },
        ],
      },
      {
        title: "Daftar Program Studi",
        url: "/kaprodi/daftar-program-studi",
        icon: <IconBuildings />,
      },
      {
        title: "Daftar Kuesioner",
        url: "/kaprodi/daftar-kuesioner",
        icon: <IconMessage />,
      },
    ],
  },
];

export const roleSidebarMenus: Record<Role, SidebarMenuGroup[]> = {
  Mahasiswa: mahasiswaSidebarMenus,
  "Dosen Capstone Project": dosenCapstoneProjectSidebarMenus,
  "Dosen Pembimbing": dosenPembimbingSidebarMenus,
  Kaprodi: kaprodiSidebarMenus,
};

export function getActiveSidebarMenu(segments: string[], sidebarMenus: SidebarMenuGroup[]) {
  const activePath = "/" + segments.join("/");

  const candidates: string[] = [];

  const findMatch = (items: SidebarMenuItem[]) => {
    for (const item of items) {
      if (item.url === activePath) {
        candidates.push(item.url);
      }

      if (activePath.startsWith(item.url + "/")) {
        candidates.push(item.url);
      }

      if (item.children) {
        findMatch(item.children);
      }
    }
  };

  for (const group of sidebarMenus) {
    findMatch(group.items);
  }

  const exact = candidates.find((url) => url === activePath);

  if (exact) {
    return exact;
  }

  if (candidates.length > 0) {
    return candidates.sort((a, b) => b.length - a.length)[0];
  }

  return undefined;
}
