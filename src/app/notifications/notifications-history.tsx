"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

export interface NotificationHistoryItem {
  id: number;
  label: string;
  message: string;
  sentAtIso: string;
  sentAtLabel: string;
}

const PAGE_SIZE = 5;

export function NotificationsHistory({
  items,
}: {
  items: NotificationHistoryItem[];
}) {
  const [visible, setVisible] = useState(PAGE_SIZE);

  return (
    <div>
      <ul className="divide-y border-y">
        {items.slice(0, visible).map((item) => (
          <li
            key={item.id}
            className="flex flex-col gap-2 py-5 sm:flex-row sm:items-baseline sm:gap-8"
          >
            <div className="flex shrink-0 items-baseline justify-between gap-4 text-sm text-muted-foreground sm:w-52 sm:flex-col sm:gap-1">
              <span>{item.label}</span>
              <time dateTime={item.sentAtIso} className="tabular-nums">
                {item.sentAtLabel}
              </time>
            </div>
            <p className="min-w-0 flex-1 text-base leading-7 break-words">
              {item.message}
            </p>
            <p className="flex shrink-0 items-center gap-2 text-sm">
              <span className="size-2.5 rounded-full bg-brand-sage" />
              Enviado
            </p>
          </li>
        ))}
      </ul>

      {visible < items.length && (
        <Button
          type="button"
          variant="outline"
          size="block"
          className="mt-6 sm:w-auto"
          onClick={() => setVisible((v) => v + PAGE_SIZE)}
        >
          Cargar más
        </Button>
      )}
    </div>
  );
}
