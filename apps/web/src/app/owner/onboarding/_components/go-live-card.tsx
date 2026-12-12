"use client";

import { Alert, AlertDialog, Button, Card, Switch } from "@heroui/react";
import { setAcceptingJobsAction } from "@web/lib/actions";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

type Props = { canGoLive: boolean; acceptingJobs: boolean; area: string };

export function GoLiveCard({ canGoLive, acceptingJobs, area }: Props) {
  const [on, setOn] = useState(acceptingJobs);
  const [error, setError] = useState<string | null>(null);
  const [confirmOff, setConfirmOff] = useState(false);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  // Turning it off asks first
  function change(next: boolean) {
    if (next) apply(true);
    else setConfirmOff(true);
  }

  function apply(next: boolean) {
    setOn(next);
    setError(null);
    startTransition(async () => {
      const result = await setAcceptingJobsAction(next);
      if (!result.ok) {
        setOn(!next);
        setError(result.error);
        return;
      }
      if (next) router.push("/owner/onboarding?step=live");
    });
  }

  return (
    <Card>
      <section aria-labelledby="live-h" className="flex flex-col gap-3">
        <div className="flex items-center gap-4">
          <div className="min-w-0 flex-1">
            <h2
              id="live-h"
              className={
                canGoLive
                  ? "text-lg font-semibold"
                  : "text-base font-semibold text-muted"
              }
            >
              Accept new requests
            </h2>
            <p
              className={
                canGoLive
                  ? "mt-0.5 text-sm text-default-soft-foreground"
                  : "mt-0.5 text-sm text-muted"
              }
            >
              {canGoLive
                ? `Turn on to let customers near ${area} pick you. Turn it off any time, like when you're away or your printer is busy.`
                : "Finish your printer, filament and pickup area to turn this on."}
            </p>
          </div>
          <Switch
            aria-labelledby="live-h"
            isSelected={on}
            isDisabled={(!canGoLive && !on) || isPending}
            onChange={change}
          >
            <Switch.Content>
              <Switch.Control>
                <Switch.Thumb />
              </Switch.Control>
            </Switch.Content>
          </Switch>
        </div>
        {error && (
          <Alert status="danger">
            <Alert.Indicator />
            <Alert.Content>
              <Alert.Title>
                {on ? "Not turned off" : "Not turned on"}
              </Alert.Title>
              <Alert.Description>{error}</Alert.Description>
            </Alert.Content>
          </Alert>
        )}
      </section>
      <AlertDialog.Backdrop isOpen={confirmOff} onOpenChange={setConfirmOff}>
        <AlertDialog.Container>
          <AlertDialog.Dialog className="sm:max-w-[400px]">
            <AlertDialog.Header>
              <AlertDialog.Icon status="warning" />
              <AlertDialog.Heading>
                Stop accepting new requests?
              </AlertDialog.Heading>
            </AlertDialog.Header>
            <AlertDialog.Body>
              <p>
                Customers won't be able to pick you. Requests already waiting
                stay until they expire, and jobs you've accepted aren't
                affected.
              </p>
            </AlertDialog.Body>
            <AlertDialog.Footer>
              <Button slot="close" variant="tertiary">
                Keep accepting
              </Button>
              <Button
                variant="danger"
                onPress={() => {
                  setConfirmOff(false);
                  apply(false);
                }}
              >
                Stop accepting
              </Button>
            </AlertDialog.Footer>
          </AlertDialog.Dialog>
        </AlertDialog.Container>
      </AlertDialog.Backdrop>
    </Card>
  );
}
