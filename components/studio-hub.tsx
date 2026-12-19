"use client";

import { Suspense, useEffect, useState } from "react";
import { DesignParam, DesignStudio } from "@/components/design-studio";
import type { Service } from "@/lib/content";
import type { ServiceSlug } from "@/lib/content-types";
import { defaultDesignId, parseSelection } from "@/lib/scenes";
import { ConstructionButton, launchFilm } from "./design-stage";
import type { Construction } from "./studio/construction";
import { cn } from "cn";

export function StudioHub({ services }: { services: Service[] }) {
  const [build, setBuild] = useState<Construction | null>(null);
  const [service, setService] = useState<ServiceSlug>("siding");
  const [designs, setDesigns] = useState<Partial<Record<ServiceSlug, string>>>({});

  useEffect(() => {
    const open = () => {
      if (window.location.hash !== "#blueprint-to-reality") return;
      setService("additions");
      setBuild(launchFilm());
      window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
    };
    const frame = requestAnimationFrame(open);
    window.addEventListener("hashchange", open);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", open);
    };
  }, []);

  return (
    <div className="grid min-w-0 grid-cols-1 gap-6">
      <Suspense fallback={null}>
        <DesignParam
          onFound={(id) => {
            const parsed = parseSelection(id);
            if (!parsed) return;
            setBuild(null);
            setService(parsed.service);
            setDesigns((current) => ({ ...current, [parsed.service]: id }));
          }}
        />
      </Suspense>
      <div className="flex min-w-0 flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div role="tablist" aria-label="Service" className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 md:mx-0 md:flex-wrap md:px-0">
          {services.map((item, index) => {
            const on = item.slug === service;
            return (
              <button
                key={item.slug}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => { setBuild(null); setService(item.slug); }}
                className={cn(
                  "flex shrink-0 items-baseline gap-2.5 rounded-full border px-4 py-2.5 text-sm transition-colors",
                  on ? "border-foreground bg-foreground text-background" : "border-border hover:border-foreground/40",
                )}
              >
                <span className={cn("font-mono text-[0.65rem]", on ? "text-background/60" : "text-muted-foreground")}>0{index + 1}</span>
                {item.name}
              </button>
            );
          })}
        </div>
        {!build && <ConstructionButton start={(next) => { setService("additions"); setBuild(next); }} />}
      </div>
      <DesignStudio
        construction={{ build, close: () => setBuild(null) }}
        key={service}
        service={service}
        value={designs[service] ?? defaultDesignId(service)}
        onChange={(id) => setDesigns((current) => ({ ...current, [service]: id }))}
      />
    </div>
  );
}
