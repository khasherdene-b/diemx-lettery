"use client";

import { useEffect, useState } from "react";
import { NEXT_YEAR } from "@/lib/letter";
import { cn } from "@/lib/utils";

const pad = (n: number) => String(n).padStart(2, "0");

/** One plain sentence that counts down to local midnight, 1 January. */
export function Countdown({ className }: { className?: string }) {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  // Rendered only on the client, so server and client markup never disagree.
  if (now === null) return <p className={cn("h-6", className)} />;

  const diff = new Date(NEXT_YEAR, 0, 1).getTime() - now;
  if (diff <= 0) return <p className={className}>Шинэ оны мэнд хүргэе!</p>;

  const s = Math.floor(diff / 1000);
  const days = Math.floor(s / 86400);
  const clock = `${pad(Math.floor((s % 86400) / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`;

  return (
    <p className={className}>
      {NEXT_YEAR} он гарахад{" "}
      <span className="font-semibold text-white tabular-nums">
        {days} өдөр {clock}
      </span>{" "}
      үлдлээ.
    </p>
  );
}
