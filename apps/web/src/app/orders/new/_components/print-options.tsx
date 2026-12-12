"use client";

import {
  Button,
  Card,
  Chip,
  ColorSwatchPicker,
  Description,
  Label,
  NumberField,
  Separator,
  TextArea,
  TextField,
} from "@heroui/react";
import { RadioButtonGroup } from "@heroui-pro/react";
import type { Colour, Material, MaterialId } from "@web/lib/data/types";
import { formatMinutes } from "@web/lib/format";
import { GRAMS_EACH, MINUTES_EACH } from "./model";

/** Matches no swatch, so the picker shows nothing selected yet. */
const NO_COLOUR = "#0000";

type Props = {
  materials: Material[];
  colours: Colour[];
  material: MaterialId | null;
  onMaterialChange: (id: MaterialId) => void;
  colourId: string | null;
  onColourChange: (id: string) => void;
  quantity: number;
  onQuantityChange: (n: number) => void;
  notes: string;
  onNotesChange: (notes: string) => void;
  showEstimate: boolean;
  canReview: boolean;
  onReview: () => void;
};

/** Step 1, right column: material, colour, quantity and notes. */
export function PrintOptions({
  materials,
  colours,
  material,
  onMaterialChange,
  colourId,
  onColourChange,
  quantity,
  onQuantityChange,
  notes,
  onNotesChange,
  showEstimate,
  canReview,
  onReview,
}: Props) {
  const colour = colours.find((c) => c.id === colourId);

  return (
    <Card className="min-w-0 border border-border md:p-6">
      <Card.Header>
        <Card.Title
          id="options-h"
          className="text-[17px] leading-6 font-semibold"
          render={(p) => <h2 {...p} />}
        >
          Print options
        </Card.Title>
      </Card.Header>
      <Card.Content className="gap-6">
        <RadioButtonGroup
          name="material"
          variant="secondary"
          value={material}
          onChange={(v) => onMaterialChange(v as MaterialId)}
          isRequired
        >
          <Label className="font-semibold">Material</Label>
          {materials.map((m) => (
            <RadioButtonGroup.Item key={m.id} value={m.id}>
              <RadioButtonGroup.Indicator className="top-1/2 -translate-y-1/2" />
              <RadioButtonGroup.ItemContent className="pe-6">
                <span className="flex items-center gap-2">
                  <Label>{m.name}</Label>
                  <span className="sr-only">, </span>
                  <Chip size="sm" variant="soft">
                    {m.tag}
                  </Chip>
                  <span className="sr-only">, </span>
                </span>
                <Description>{m.hint}</Description>
              </RadioButtonGroup.ItemContent>
            </RadioButtonGroup.Item>
          ))}
        </RadioButtonGroup>

        <div className="flex flex-col gap-3">
          <div>
            <span id="colour-label" className="text-sm font-semibold">
              Colour
            </span>
            <p id="colour-help" className="text-[13px] text-muted">
              In stock with owners near you
            </p>
          </div>
          <ColorSwatchPicker
            size="xl"
            aria-labelledby="colour-label"
            aria-describedby="colour-help"
            value={colour?.hex ?? NO_COLOUR}
            onChange={(value) => {
              const hex = value.toString("hex").toLowerCase();
              const picked = colours.find((c) => c.hex.toLowerCase() === hex);
              if (picked) onColourChange(picked.id);
            }}
          >
            {colours.map((c) => (
              <ColorSwatchPicker.Item
                key={c.id}
                color={c.hex}
                aria-label={c.name}
              >
                <ColorSwatchPicker.Swatch colorName={c.name} />
                <ColorSwatchPicker.Indicator />
              </ColorSwatchPicker.Item>
            ))}
          </ColorSwatchPicker>
          <p className="text-sm" aria-hidden="true">
            {colour ? (
              colour.name
            ) : (
              <span className="text-muted">No colour chosen</span>
            )}
          </p>
        </div>

        <NumberField
          value={quantity}
          onChange={(n) => {
            if (typeof n === "number" && !Number.isNaN(n)) onQuantityChange(n);
          }}
          minValue={1}
          maxValue={50}
          name="quantity"
        >
          <Label className="font-semibold">Quantity</Label>
          <NumberField.Group>
            <NumberField.DecrementButton aria-label="Decrease quantity" />
            <NumberField.Input className="w-14 tabular-nums" />
            <NumberField.IncrementButton aria-label="Increase quantity" />
          </NumberField.Group>
          {showEstimate && (
            <Description className="tabular-nums">
              ≈ {GRAMS_EACH} g · {formatMinutes(MINUTES_EACH)} per piece
            </Description>
          )}
        </NumberField>

        <TextField value={notes} onChange={onNotesChange}>
          <Label className="font-semibold">Notes for the owner</Label>
          <TextArea rows={3} maxLength={500} />
          <Description>Optional</Description>
        </TextField>

        <Separator />

        <div className="flex flex-col gap-2">
          <Button fullWidth isDisabled={!canReview} onPress={onReview}>
            Review order
          </Button>
          {!canReview && (
            <p className="text-center text-[13px] text-muted">
              Add a model, then choose a material and colour.
            </p>
          )}
        </div>
      </Card.Content>
    </Card>
  );
}
