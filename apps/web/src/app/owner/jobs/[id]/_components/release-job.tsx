"use client";

import {
  Alert,
  Button,
  Card,
  Description,
  Label,
  Modal,
  Spinner,
  TextArea,
  TextField,
  useOverlayState,
} from "@heroui/react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { releaseJobAction } from "@/lib/actions";

type Props = { jobId: string; title: string; customerName: string };

/** "Can't finish this job?": release it back to the board with a reason. */
export function ReleaseJob({ jobId, title, customerName }: Props) {
  const router = useRouter();
  const modal = useOverlayState();
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string>();
  const [isPending, startTransition] = useTransition();
  const firstName = customerName.split(" ")[0];

  const release = () => {
    if (!reason.trim()) return;
    setError(undefined);
    startTransition(async () => {
      const result = await releaseJobAction(jobId, reason);
      if (result.ok) {
        modal.close();
        router.push("/owner");
      } else {
        setError(result.error);
      }
    });
  };

  return (
    <Card role="region" aria-labelledby="release-heading">
      <Card.Header>
        <h2 id="release-heading" className="text-[17px] font-semibold">
          Can't finish this job?
        </h2>
        <Card.Description>
          Releasing puts it back on the job board and tells {firstName}. You'll
          be asked to confirm.
        </Card.Description>
      </Card.Header>
      <Card.Footer>
        <Button variant="outline" className="text-danger" onPress={modal.open}>
          Release job…
        </Button>
      </Card.Footer>
      <Modal.Backdrop
        isOpen={modal.isOpen}
        onOpenChange={(open) => {
          if (!isPending) modal.setOpen(open);
        }}
      >
        <Modal.Container>
          <Modal.Dialog className="sm:max-w-md">
            <Modal.CloseTrigger />
            <Modal.Header>
              <Modal.Heading>Release {title}?</Modal.Heading>
            </Modal.Header>
            <Modal.Body>
              <form
                id="release-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  release();
                }}
              >
                <TextField
                  fullWidth
                  isRequired
                  isInvalid={Boolean(error)}
                  value={reason}
                  onChange={(value) => {
                    setReason(value);
                    setError(undefined);
                  }}
                  isDisabled={isPending}
                  validationBehavior="aria"
                >
                  <Label>Reason</Label>
                  <TextArea
                    rows={4}
                    placeholder="For example, my printer needs a repair."
                  />
                  <Description>
                    {firstName} sees this. The job goes back on the board for
                    other owners.
                  </Description>
                </TextField>
                <div aria-live="polite">
                  {error && (
                    <Alert status="danger" className="mt-3 bg-danger-soft">
                      <Alert.Indicator />
                      <Alert.Content>
                        <Alert.Title>{error}</Alert.Title>
                      </Alert.Content>
                    </Alert>
                  )}
                </div>
              </form>
            </Modal.Body>
            <Modal.Footer>
              <Button slot="close" variant="secondary" isDisabled={isPending}>
                Keep job
              </Button>
              <Button
                type="submit"
                form="release-form"
                variant="danger"
                isDisabled={!reason.trim()}
                isPending={isPending}
              >
                {({ isPending }) => (
                  <>
                    {isPending && <Spinner color="current" size="sm" />}
                    Release job
                  </>
                )}
              </Button>
            </Modal.Footer>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Card>
  );
}
