"use client";

import {
  Card,
  Description,
  FieldError,
  Input,
  Label,
  ListBox,
  Select,
  TextField,
} from "@heroui/react";
import { useState } from "react";
import { updatePickupLocationAction } from "@/lib/actions";
import { SaveError, SaveStatus, useAutosave } from "./autosave";

type Props = { area: string; address: string; areas: string[] };

export function PickupCard({
  area: savedArea,
  address: savedAddress,
  areas,
}: Props) {
  const [area, setArea] = useState(savedArea);
  const [address, setAddress] = useState(savedAddress);
  // Last values the server accepted, for rollback and to skip no-op saves
  const [saved, setSaved] = useState({
    area: savedArea,
    address: savedAddress,
  });
  const [failedField, setFailedField] = useState<"area" | "address" | null>(
    null,
  );
  const autosave = useAutosave();

  function persist(field: "area" | "address", next: typeof saved) {
    setFailedField(field);
    autosave.save(
      async () => {
        const result = await updatePickupLocationAction(
          next.area,
          next.address,
        );
        if (result.ok) setSaved({ ...next, address: next.address.trim() });
        return result;
      },
      () => {
        if (field === "area") setArea(saved.area);
      },
    );
  }

  const addressError =
    failedField === "address" && !autosave.isPending ? autosave.error : null;
  const areaError =
    failedField === "area" && !autosave.isPending ? autosave.error : null;

  return (
    <Card>
      <Card.Header className="flex-row items-start justify-between gap-4">
        <h2 className="text-[17px] font-semibold">Pickup location</h2>
        <SaveStatus isPending={autosave.isPending} saved={autosave.saved} />
      </Card.Header>
      <Card.Content className="gap-3.5">
        <SaveError error={areaError} />
        <Select
          fullWidth
          value={area}
          onChange={(key) => {
            if (typeof key !== "string" || key === area) return;
            setArea(key);
            persist("area", { area: key, address: address.trim() });
          }}
        >
          <Label>Area</Label>
          <Select.Trigger>
            <Select.Value />
            <Select.Indicator />
          </Select.Trigger>
          <Select.Popover>
            <ListBox>
              {areas.map((a) => (
                <ListBox.Item key={a} id={a} textValue={a}>
                  {a}
                  <ListBox.ItemIndicator />
                </ListBox.Item>
              ))}
            </ListBox>
          </Select.Popover>
          <Description>Shown on every job</Description>
        </Select>
        <TextField
          fullWidth
          name="address"
          autoComplete="street-address"
          value={address}
          onChange={setAddress}
          onBlur={() => {
            if (address.trim() === saved.address) return;
            persist("address", { area, address: address.trim() });
          }}
          isInvalid={Boolean(addressError)}
        >
          <Label>Full address</Label>
          <Input />
          <Description>Shown only when a job is ready</Description>
          <FieldError>{addressError}</FieldError>
        </TextField>
      </Card.Content>
    </Card>
  );
}
