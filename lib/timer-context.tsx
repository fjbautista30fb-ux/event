"use client";

import { createContext, useContext, useState, ReactNode } from "react";

interface TimerContextType {
  isTimerDone: boolean;
  setIsTimerDone: (done: boolean) => void;
}

const TimerContext = createContext<TimerContextType | undefined>(undefined);

export function TimerProvider({ children }: { children: ReactNode }) {
  const [isTimerDone, setIsTimerDone] = useState(false);

  return (
    <TimerContext.Provider value={{ isTimerDone, setIsTimerDone }}>
      {children}
    </TimerContext.Provider>
  );
}

export function useTimer() {
  const context = useContext(TimerContext);
  if (context === undefined) {
    throw new Error("useTimer must be used within a TimerProvider");
  }
  return context;
}

