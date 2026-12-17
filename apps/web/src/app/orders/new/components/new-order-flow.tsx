"use client";

import { Button, Card } from "@heroui/react";
import { Stepper } from "@heroui-pro/react";
import { createOrderAction } from "@web/lib/actions";
import type {
  MaterialId,
  ModelFile,
  OrderOptions,
  TravelRange,
} from "@web/lib/data/types";
import { formatMinutes } from "@web/lib/format";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import {
  checkModel,
  fakeDimensions,
  GRAMS_EACH,
  isAcceptedFile,
  MAX_FILE_BYTES,
  MINUTES_EACH,
  type ModelState,
  scaleFile,
  titleFromFileName,
} from "./model";
import { ModelCard, type ModelSource } from "./model-card";
import { PrintOptions } from "./print-options";
import { ReviewStep } from "./review-step";

type Step = "options" | "review";

/** The whole new-order flow: step 1 model and options, step 2 review and submit. */
export function NewOrderFlow({ options }: { options: OrderOptions }) {
  const router = useRouter();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [step, setStep] = useState<Step>("options");
  const [source, setSource] = useState<ModelSource>("upload");
  const [origin, setOrigin] = useState<ModelSource>("upload");
  const [model, setModel] = useState<ModelState>({ kind: "empty" });
  const [title, setTitle] = useState("");
  const [material, setMaterial] = useState<MaterialId | null>(null);
  const [colourId, setColourId] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState("");
  const [area, setArea] = useState(options.areas[0] ?? "");
  const [travel, setTravel] = useState<TravelRange>("km5");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, startSubmit] = useTransition();

  const stopTimer = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };

  // Stop the mock upload if the customer leaves the page mid-way
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  function check(file: ModelFile) {
    setModel({ kind: "checking", file });
    timer.current = setTimeout(() => setModel(checkModel(file)), 900);
  }

  /** Mock upload: a few progress ticks, then the check. */
  function upload(file: ModelFile, progress = 0) {
    if (progress >= 100) return check(file);
    setModel({ kind: "uploading", file, progress });
    timer.current = setTimeout(() => upload(file, progress + 20), 160);
  }

  function handleFile(file: File) {
    stopTimer();
    setOrigin("upload");
    if (!isAcceptedFile(file.name))
      return setModel({ kind: "wrong-type", name: file.name });
    if (file.size > MAX_FILE_BYTES)
      return setModel({
        kind: "too-large",
        name: file.name,
        sizeBytes: file.size,
      });
    setTitle(titleFromFileName(file.name));
    upload({
      name: file.name,
      sizeBytes: file.size,
      dimensionsMm: fakeDimensions(file.name),
    });
  }

  function handleLink(file: ModelFile) {
    stopTimer();
    setOrigin("link");
    setTitle(titleFromFileName(file.name));
    check(file);
  }

  function reset() {
    stopTimer();
    setModel({ kind: "empty" });
  }

  function goTo(next: Step) {
    setStep(next);
    setError(null);
    window.scrollTo({ top: 0 });
    // Move focus to the new step's heading once it has rendered
    requestAnimationFrame(() => headingRef.current?.focus());
  }

  const selectedMaterial = options.materials.find((m) => m.id === material);
  const selectedColour = options.colours.find((c) => c.id === colourId);
  const ready = model.kind === "ready" ? model : null;
  const canReview = Boolean(
    ready && title.trim() && selectedMaterial && selectedColour,
  );

  function submit() {
    if (!ready || !selectedMaterial || !selectedColour) return;
    setError(null);
    startSubmit(async () => {
      const result = await createOrderAction({
        title: title.trim(),
        file: ready.file,
        material: selectedMaterial.id,
        colourId: selectedColour.id,
        quantity,
        notes: notes.trim() || undefined,
        pickupArea: area,
        travel,
      });
      if (result.ok) router.push(`/orders/${result.data.id}/submitted`);
      else setError(result.error);
    });
  }

  const reviewing =
    step === "review" && ready && selectedMaterial && selectedColour;

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 pt-4">
      <div className="flex flex-col gap-4">
        <header className="flex flex-col gap-1">
          <h1
            ref={headingRef}
            tabIndex={-1}
            className="font-semibold text-2xl outline-none"
          >
            {reviewing ? "Review order" : "New order"}
          </h1>
          <p className="text-muted text-sm">
            {reviewing
              ? "Check the details and tell us where you'll collect from."
              : "Upload a model and choose how it's printed. A Maker near you picks it up."}
          </p>
        </header>
        <Stepper
          aria-label="Order steps"
          currentStep={reviewing ? 1 : 0}
          size="sm"
          className="max-w-md"
        >
          <Stepper.Step>
            <Stepper.Indicator />
            <Stepper.Content>
              <Stepper.Title>Model and options</Stepper.Title>
            </Stepper.Content>
            <Stepper.Separator />
          </Stepper.Step>
          <Stepper.Step>
            <Stepper.Indicator />
            <Stepper.Content>
              <Stepper.Title>Review</Stepper.Title>
            </Stepper.Content>
            <Stepper.Separator />
          </Stepper.Step>
        </Stepper>
      </div>

      {reviewing ? (
        <ReviewStep
          file={ready.file}
          title={title.trim()}
          material={selectedMaterial}
          colour={selectedColour}
          quantity={quantity}
          notes={notes}
          areas={options.areas}
          area={area}
          onAreaChange={setArea}
          travel={travel}
          onTravelChange={setTravel}
          ownersInRange={options.ownersInRange}
          error={error}
          isSubmitting={isSubmitting}
          onSubmit={submit}
          onBack={() => goTo("options")}
        />
      ) : (
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
          <div className="flex min-w-0 flex-col gap-6 lg:col-span-2">
            <ModelCard
              model={model}
              source={source}
              origin={origin}
              onSourceChange={setSource}
              onFile={handleFile}
              onLink={handleLink}
              onCancel={reset}
              onReset={reset}
              onScale={(percent) => {
                if (model.kind !== "too-big") return;
                setModel({
                  kind: "ready",
                  file: scaleFile(model.file, percent),
                  scaledPercent: percent,
                });
              }}
              onAcceptHoles={() => {
                if (model.kind === "has-holes")
                  setModel({ kind: "ready", file: model.file });
              }}
              title={title}
              onTitleChange={setTitle}
              colourHex={selectedColour?.hex}
            />
            <PrintOptions
              materials={options.materials}
              colours={options.colours}
              material={material}
              onMaterialChange={setMaterial}
              colourId={colourId}
              onColourChange={setColourId}
              quantity={quantity}
              onQuantityChange={setQuantity}
              notes={notes}
              onNotesChange={setNotes}
              showEstimate={model.kind === "ready"}
            />
          </div>
          <aside aria-labelledby="summary-h" className="lg:sticky lg:top-6">
            <Card>
              <Card.Header>
                <Card.Title id="summary-h" render={(p) => <h2 {...p} />}>
                  Order summary
                </Card.Title>
              </Card.Header>
              <Card.Content>
                <dl className="grid grid-cols-2 gap-y-2.5 text-sm">
                  <dt className="text-muted">Model</dt>
                  <dd className="truncate text-right">
                    {ready && title.trim() ? title.trim() : "Not added"}
                  </dd>
                  <dt className="text-muted">Material</dt>
                  <dd className="text-right">
                    {selectedMaterial?.name ?? "Not chosen"}
                  </dd>
                  <dt className="text-muted">Colour</dt>
                  <dd className="text-right">
                    {selectedColour?.name ?? "Not chosen"}
                  </dd>
                  <dt className="text-muted">Quantity</dt>
                  <dd className="text-right tabular-nums">{quantity}</dd>
                  {ready ? (
                    <>
                      <dt className="text-muted">Filament, estimated</dt>
                      <dd className="text-right tabular-nums">
                        ≈ {GRAMS_EACH * quantity} g
                      </dd>
                      <dt className="text-muted">Print time, estimated</dt>
                      <dd className="text-right tabular-nums">
                        ≈ {formatMinutes(MINUTES_EACH * quantity)}
                      </dd>
                    </>
                  ) : null}
                </dl>
              </Card.Content>
              <Card.Footer className="flex-col gap-2">
                <Button
                  fullWidth
                  isDisabled={!canReview}
                  onPress={() => goTo("review")}
                >
                  Review order
                </Button>
                {!canReview && (
                  <p className="text-center text-muted text-sm">
                    Add a model, then choose a material and colour.
                  </p>
                )}
              </Card.Footer>
            </Card>
          </aside>
        </div>
      )}
    </div>
  );
}
