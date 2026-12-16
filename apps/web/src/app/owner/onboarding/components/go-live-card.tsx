"use client";

import { Alert, AlertDialog, Button, Card, Switch } from "@heroui/react";
import { AlertSettings } from "@web/app/owner/components/alert-settings";
import { setAcceptingJobsAction } from "@web/lib/actions";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

type Props = {
  canGoLive: boolean;
  acceptingJobs: boolean;
  area: string;
  /** Email alerts on or off; null hides the alert settings. */
  emailAlerts: boolean | null;
};

export function GoLiveCard({
  canGoLive,
  acceptingJobs,
  area,
  emailAlerts,
}: Props) {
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
      if (next) router.push("/owner?live=1");
    });
  }

  return (
    <Card className="px-6 py-5 md:px-7 md:py-6">
      <section aria-labelledby="live-h" className="flex flex-col gap-3">
        <div className="flex items-center gap-4">
          <div className="min-w-0 flex-1">
            <h2
              id="live-h"
              className={
                canGoLive
                  ? "text-[22px] font-bold tracking-[-0.01em]"
                  : "text-[17px] font-semibold"
              }
            >
              Accept new requests
            </h2>
            <p
              className={
                canGoLive
                  ? "mt-1 text-[15px] text-muted"
                  : "mt-0.5 text-[15px] text-muted"
              }
            >
              {canGoLive
                ? `Turn on to let customers near ${area} pick you. Turn it off any time, like when you're away or your printers are busy.`
                : "Turns on after your details, printers (each with a photo), filament, pickup area and prices are set up."}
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
      {emailAlerts !== null && (
        <div className="mt-5 border-t border-separator pt-5">
          <AlertSettings
            emailAlerts={emailAlerts}
            footnote="Turn on opens your browser's permission prompt. Change either one any time in Profile."
          />
        </div>
      )}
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
