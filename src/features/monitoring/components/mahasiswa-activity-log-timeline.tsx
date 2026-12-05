import { format } from "date-fns";
import { IconLogs } from "@tabler/icons-react";
import { id as localeId } from "date-fns/locale";
import { MahasiswaActivityLog } from "../types";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Timeline, TimelineDate, TimelineHeader, TimelineIndicator, TimelineItem, TimelineSeparator, TimelineTitle } from "@/components/ui/timeline";

interface MahasiswaActivityLogTimeline {
  data: MahasiswaActivityLog;
}

export function MahasiswaActivityLogTimeline({ data }: MahasiswaActivityLogTimeline) {
  const logs = [
    {
      entity: "Tim",
      title: "Log Aktivitas Tim",
      data: data.tim,
    },
    {
      entity: "Proposal",
      title: "Log Aktivitas Proposal",
      data: data.proposal,
    },
    {
      entity: "Resume",
      title: "Log Aktivitas Resume",
      data: data.resume,
    },
  ];

  const entities = logs.map((log) => log.entity);

  return (
    <Accordion className="gap-6" multiple defaultValue={entities}>
      {logs.map((log) => (
        <AccordionItem key={log.entity} value={log.entity} className="border rounded-xl bg-card divide-y">
          <AccordionTrigger className="p-6 hover:no-underline">
            <h1 className="font-heading text-base leading-normal font-medium">{log.title}</h1>
          </AccordionTrigger>
          <AccordionContent className="p-6">
            {log.data.length === 0 ? (
              <Empty className="border">
                <EmptyHeader className="max-w-none!">
                  <EmptyMedia variant="icon">
                    <IconLogs />
                  </EmptyMedia>
                  <EmptyTitle>Tidak Ada Aktivitas {log.entity}</EmptyTitle>
                  <EmptyDescription>Semua log aktivitas {log.entity.toLowerCase()} mahasiswa akan ditampilkan disini</EmptyDescription>
                </EmptyHeader>
              </Empty>
            ) : (
              <Timeline className="w-full" value={log.data.length - 1}>
                {log.data.map((item, index) => (
                  <TimelineItem key={item.id} step={index}>
                    <TimelineHeader>
                      <TimelineSeparator />
                      <TimelineDate>{format(item.createdAt, "eeee, dd MMMM yyyy, HH:mm", { locale: localeId })}</TimelineDate>
                      <TimelineTitle>{item.pesan}</TimelineTitle>
                      <TimelineIndicator />
                    </TimelineHeader>
                  </TimelineItem>
                ))}
              </Timeline>
            )}
          </AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}
