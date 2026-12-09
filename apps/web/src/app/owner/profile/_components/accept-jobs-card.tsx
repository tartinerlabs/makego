"use client";

import { Card, Description, Label, Switch } from "@heroui/react";
import { useState } from "react";
import { setAcceptingJobsAction } from "@/lib/actions";
import { SaveError, SaveStatus, useAutosave } from "./autosave";

export function AcceptJobsCard({ initialOn }: { initialOn: boolean }) {
  const [on, setOn] = useState(initialOn);
  const { isPending, saved, error, save } = useAutosave();

  function change(next: boolean) {
    setOn(next);
    save(
      () => setAcceptingJobsAction(next),
      () => setOn(!next),
    );
  }

  return (
    <Card className="w-full md:w-80 md:shrink-0">
      <div className="flex items-start justify-between gap-3">
        <Switch isSelected={on} onChange={change}>
          <Switch.Content>
            <Switch.Control>
              <Switch.Thumb />
            </Switch.Control>
            <div className="flex flex-col gap-0.5">
              <Label className="font-semibold">Accept new jobs</Label>
              <Description>
                {on
                  ? "New jobs that match your stock show on your board."
                  : "You won’t be able to claim new jobs."}
              </Description>
            </div>
          </Switch.Content>
        </Switch>
        <SaveStatus isPending={isPending} saved={saved} />
      </div>
      <SaveError error={error} />
    </Card>
  );
}
