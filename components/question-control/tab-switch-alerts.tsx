"use client";

import { useEffect, useState } from "react";
import { getSocket } from "@/lib/socket";

interface TabSwitch {
  teamId: number;
  teamName: string;
  count: number;
}

export function TabSwitchAlerts() {
  const [switches, setSwitches] = useState<TabSwitch[]>([]);

  useEffect(() => {
    const socket = getSocket();
    const watch = () => socket.emit("watch-tab-switches");

    socket.on("tab-switches", setSwitches);
    socket.on("connect", watch); // join again after a reconnect
    if (socket.connected) watch();

    return () => {
      socket.off("tab-switches", setSwitches);
      socket.off("connect", watch);
    };
  }, []);

  if (switches.length === 0) return null;

  return (
    <div className="fixed bottom-4 left-4 z-50 max-h-60 overflow-y-auto rounded-lg border bg-background p-3 text-sm shadow-lg">
      <p className="mb-1 font-semibold">Left the quiz page</p>
      <ul>
        {[...switches]
          .sort((a, b) => b.count - a.count)
          .map((s) => (
            <li key={s.teamId} className="flex justify-between gap-6">
              <span>{s.teamName}</span>
              <span className="tabular-nums">{s.count}×</span>
            </li>
          ))}
      </ul>
    </div>
  );
}
