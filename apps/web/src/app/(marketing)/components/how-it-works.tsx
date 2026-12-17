"use client";

import { Tabs } from "@heroui/react";
import { motion, useReducedMotion } from "motion/react";
import { type ReactNode, useState } from "react";

type Step = { title: string; body: string; visual: ReactNode };

/** The three steps as vertical tabs. Picking one shows that step's app screen. */
export function HowItWorks({ steps }: { steps: Step[] }) {
  const [selected, setSelected] = useState("0");
  const reduce = useReducedMotion();

  return (
    <Tabs
      orientation="vertical"
      selectedKey={selected}
      onSelectionChange={(key) => setSelected(String(key))}
      className="grid w-full gap-8 lg:grid-cols-2 lg:gap-12"
    >
      <Tabs.ListContainer className="w-full">
        <Tabs.List aria-label="How it works" className="w-full">
          {steps.map((step, i) => (
            <Tabs.Tab
              key={step.title}
              id={String(i)}
              className="h-auto w-full items-start justify-start gap-4 whitespace-normal p-4 text-left"
            >
              <span
                aria-hidden="true"
                className="flex size-8 shrink-0 items-center justify-center rounded-full bg-foreground font-semibold text-background text-sm tabular-nums"
              >
                {i + 1}
              </span>
              <span className="flex flex-col gap-1">
                <span className="font-semibold text-foreground text-lg">
                  <span className="sr-only">Step {i + 1}: </span>
                  {step.title}
                </span>
                <span className="font-normal text-muted">{step.body}</span>
              </span>
              <Tabs.Indicator />
            </Tabs.Tab>
          ))}
        </Tabs.List>
      </Tabs.ListContainer>
      {steps.map((step, i) => (
        <Tabs.Panel
          key={step.title}
          id={String(i)}
          className="flex items-center justify-center rounded-3xl bg-surface-secondary p-6 md:p-10"
        >
          <motion.div
            className="w-full max-w-sm"
            initial={{
              opacity: 0,
              y: reduce ? 0 : 16,
              scale: reduce ? 1 : 0.98,
            }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.3, ease: [0.23, 1, 0.32, 1] }}
          >
            {step.visual}
          </motion.div>
        </Tabs.Panel>
      ))}
    </Tabs>
  );
}
