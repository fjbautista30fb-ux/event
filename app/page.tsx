"use client";

import { useState, useRef, useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

function AccessCodeForm() {
  const [codes, setCodes] = useState<string[]>(["", "", "", "", "", ""]);
  const [isLoading, setIsLoading] = useState(false);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const searchParams = useSearchParams();
  const router = useRouter();

  useEffect(() => {
    // Focus first input on mount
    inputRefs.current[0]?.focus();
  }, []);

  useEffect(() => {
    // Handle error messages from redirects
    const error = searchParams.get("error");
    if (error) {
      let errorMessage = "Invalid access code";
      if (error === "notfound") {
        errorMessage = "Access code not found";
      } else if (error === "inactive") {
        errorMessage = "Access code is not active";
      } else if (error === "invalid") {
        errorMessage = "Invalid access code format";
      }
      toast.error(errorMessage);
      // Clear the error parameter from URL
      router.replace("/", { scroll: false });
    }
  }, [searchParams, router]);

  const handleChange = (index: number, value: string) => {
    // Only allow alphanumeric characters
    const sanitizedValue = value.replace(/[^A-Za-z0-9]/g, "").toUpperCase();

    if (sanitizedValue.length > 1) {
      // Handle paste: fill multiple inputs
      const chars = sanitizedValue.slice(0, 6).split("");
      const newCodes = [...codes];
      chars.forEach((char, i) => {
        if (index + i < 6) {
          newCodes[index + i] = char;
        }
      });
      setCodes(newCodes);

      // Focus the next empty input or the last one
      const nextIndex = Math.min(index + chars.length, 5);
      inputRefs.current[nextIndex]?.focus();
    } else {
      // Single character input
      const newCodes = [...codes];
      newCodes[index] = sanitizedValue;
      setCodes(newCodes);

      // Move to next input if value entered
      if (sanitizedValue && index < 5) {
        inputRefs.current[index + 1]?.focus();
      }
    }
  };

  const handleKeyDown = (
    index: number,
    e: React.KeyboardEvent<HTMLInputElement>
  ) => {
    if (e.key === "Backspace" && !codes[index] && index > 0) {
      // Move to previous input on backspace if current is empty
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowLeft" && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < 5) {
      inputRefs.current[index + 1]?.focus();
    } else if (e.key === "Enter") {
      e.preventDefault();
      handleSubmit(e as unknown as React.FormEvent);
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData("text");
    const sanitized = pastedData.replace(/[^A-Za-z0-9]/g, "").toUpperCase();

    if (sanitized.length > 0) {
      const chars = sanitized.slice(0, 6).split("");
      const newCodes = [...codes];
      chars.forEach((char, i) => {
        if (i < 6) {
          newCodes[i] = char;
        }
      });
      setCodes(newCodes);

      // Focus the next empty input or the last one
      const nextIndex = Math.min(chars.length, 5);
      inputRefs.current[nextIndex]?.focus();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const accessCode = codes.join("");

    if (!accessCode.trim()) {
      toast.error("Please enter an access code");
      inputRefs.current[0]?.focus();
      return;
    }

    // Validate format (6 alphanumeric characters)
    if (accessCode.length !== 6 || !/^[A-Za-z0-9]+$/.test(accessCode)) {
      toast.error("Access code must be exactly 6 alphanumeric characters");
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch("/api/teams/validate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ access_code: accessCode }),
      });

      const data = await response.json();

      if (!response.ok) {
        toast.error(data.error || "Invalid access code");
        // Clear and refocus on error
        setCodes(["", "", "", "", "", ""]);
        inputRefs.current[0]?.focus();
        return;
      }

      if (data.valid) {
        // Redirect to entry page with access code
        router.push(`/entry/${accessCode}`);
      }
    } catch (error) {
      console.error("Error validating access code:", error);
      toast.error("Failed to validate access code. Please try again.");
      setCodes(["", "", "", "", "", ""]);
      inputRefs.current[0]?.focus();
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-50 font-sans dark:bg-black">
      <main className="container mx-auto px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex items-center justify-center min-h-[calc(100vh-4rem)]">
          <div className="w-full max-w-md space-y-6">
            <div className="text-center space-y-2">
              <h1 className="text-3xl font-bold tracking-tight">
                Enter Access Code
              </h1>
              <p className="text-muted-foreground">
                Please enter your 6-character access code to continue
              </p>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="flex justify-center gap-2 sm:gap-3">
                {codes.map((code, index) => (
                  <Input
                    key={index}
                    ref={(el) => {
                      inputRefs.current[index] = el;
                    }}
                    type="text"
                    inputMode="text"
                    value={code}
                    onChange={(e) => handleChange(index, e.target.value)}
                    onKeyDown={(e) => handleKeyDown(index, e)}
                    onPaste={handlePaste}
                    maxLength={1}
                    className="w-12 h-14 sm:w-14 sm:h-16 text-center text-xl font-mono font-bold uppercase border-2 focus-visible:ring-2 focus-visible:ring-ring"
                    disabled={isLoading}
                    autoComplete="off"
                    autoCorrect="off"
                    autoCapitalize="off"
                    spellCheck="false"
                  />
                ))}
              </div>
              <Button
                type="submit"
                className="w-full"
                size="lg"
                disabled={isLoading || codes.join("").length !== 6}
              >
                {isLoading ? "Validating..." : "Enter"}
              </Button>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}

export default function Home() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-zinc-50 font-sans dark:bg-black">
          <main className="container mx-auto px-4 py-8 sm:px-6 lg:px-8">
            <div className="flex items-center justify-center min-h-[calc(100vh-4rem)]">
              <div className="w-full max-w-md space-y-6">
                <div className="text-center space-y-2">
                  <h1 className="text-3xl font-bold tracking-tight">
                    Enter Access Code
                  </h1>
                  <p className="text-muted-foreground">
                    Please enter your 6-character access code to continue
                  </p>
                </div>
              </div>
            </div>
          </main>
        </div>
      }
    >
      <AccessCodeForm />
    </Suspense>
  );
}
