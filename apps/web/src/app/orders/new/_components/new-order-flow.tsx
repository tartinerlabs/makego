"use client";

import { Chip } from "@heroui/react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { createOrderAction } from "@/lib/actions";
import type {
  MaterialId,
  ModelFile,
  OrderOptions,
  TravelRange,
} from "@/lib/data/types";
import { CheckIcon } from "./icons";
import {
  checkModel,
  fakeDimensions,
  isAcceptedFile,
  MAX_FILE_BYTES,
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
    <div>
      <div className="mb-7 flex flex-col gap-3">
        <StepPills step={reviewing ? "review" : "options"} />
        <div>
          <h1
            ref={headingRef}
            tabIndex={-1}
            className="text-[26px] leading-[1.15] font-semibold tracking-[-0.025em] outline-none md:text-[30px]"
          >
            {reviewing ? "Review order" : "New order"}
          </h1>
          <p className="mt-1 text-sm text-muted md:mt-1.5 md:text-[15px]">
            {reviewing
              ? "Check the details and tell us where you'll collect from."
              : "Upload a model and choose how it's printed. A printer owner near you picks it up."}
          </p>
        </div>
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
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,400px)]">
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
            canReview={canReview}
            onReview={() => goTo("review")}
          />
        </div>
      )}
    </div>
  );
}

function StepPills({ step }: { step: Step }) {
  const onReview = step === "review";
  return (
    <ol aria-label="Order steps" className="flex flex-wrap gap-2">
      <li aria-current={onReview ? undefined : "step"}>
        <Chip size="lg" variant="soft" color={onReview ? "default" : "accent"}>
          {onReview ? (
            <CheckIcon size={14} />
          ) : (
            <span className="tabular-nums">1</span>
          )}
          <Chip.Label>Model and options</Chip.Label>
        </Chip>
      </li>
      <li aria-current={onReview ? "step" : undefined}>
        <Chip size="lg" variant="soft" color={onReview ? "accent" : "default"}>
          <span className="tabular-nums">2</span>
          <Chip.Label>Review</Chip.Label>
        </Chip>
      </li>
    </ol>
  );
}
