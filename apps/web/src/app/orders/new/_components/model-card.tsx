"use client";

import {
  Alert,
  Button,
  Card,
  Chip,
  Description,
  FieldError,
  Form,
  Input,
  Label,
  Link,
  ProgressBar,
  Spinner,
  Tabs,
  TextField,
} from "@heroui/react";
import { DropZone, useDropZonePickerContext } from "@heroui-pro/react";
import { type ReactNode, useState } from "react";
import type { ModelFile } from "@/lib/data/types";
import { formatBytes, formatDimensions } from "@/lib/format";
import { CubeIcon, UploadIcon } from "./icons";
import {
  ACCEPT_ATTR,
  extensionOf,
  fileFromLink,
  fitPercent,
  LARGEST_PRINTER_MM,
  type ModelState,
} from "./model";

export type ModelSource = "upload" | "link";

type DropEvent = Parameters<NonNullable<DropZone["AreaProps"]["onDrop"]>>[0];

type Props = {
  model: ModelState;
  source: ModelSource;
  /** Where the current model came from, so Replace knows what to do. */
  origin: ModelSource;
  onSourceChange: (source: ModelSource) => void;
  onFile: (file: File) => void;
  onLink: (file: ModelFile) => void;
  onCancel: () => void;
  onReset: () => void;
  onScale: (percent: number) => void;
  onAcceptHoles: () => void;
  title: string;
  onTitleChange: (title: string) => void;
  /** Selected colour, tints the preview. */
  colourHex?: string;
};

/** Step 1, left column: where the model comes from and how it checked out. */
export function ModelCard(props: Props) {
  const { model, source, onSourceChange, onFile } = props;
  const hasModel = model.kind !== "empty";
  // A chosen model shows on both tabs; a file rejected before upload only on its own tab
  const showsModel = (panel: ModelSource) =>
    hasModel && ("file" in model || props.origin === panel);

  return (
    <Card className="min-w-0 border border-border md:p-6">
      <Card.Header>
        <Card.Title
          id="model-h"
          className="text-[17px] leading-6 font-semibold"
          render={(p) => <h2 {...p} />}
        >
          Model
        </Card.Title>
      </Card.Header>
      <Card.Content>
        <DropZone className="flex flex-col gap-4">
          <DropZone.Input
            accept={ACCEPT_ATTR}
            onSelect={(files) => {
              const file = files.item(0);
              if (file) onFile(file);
            }}
          />
          <Tabs
            className="w-full"
            selectedKey={source}
            onSelectionChange={(key) => onSourceChange(key as ModelSource)}
          >
            <Tabs.ListContainer>
              <Tabs.List aria-label="Model source">
                <Tabs.Tab
                  id="upload"
                  className="whitespace-nowrap px-2.5 sm:px-4"
                >
                  Upload file
                  <Tabs.Indicator />
                </Tabs.Tab>
                <Tabs.Tab
                  id="link"
                  className="whitespace-nowrap px-2.5 sm:px-4"
                >
                  Paste link
                  <Tabs.Indicator />
                </Tabs.Tab>
                <Tabs.Tab
                  id="catalog"
                  className="whitespace-nowrap px-2.5 sm:px-4"
                  isDisabled
                >
                  Catalog
                  <Chip size="sm" variant="secondary">
                    Soon
                  </Chip>
                  <Tabs.Indicator />
                </Tabs.Tab>
              </Tabs.List>
            </Tabs.ListContainer>
            <Tabs.Panel id="upload" className="p-0">
              {showsModel("upload") ? (
                <ModelStatus {...props} />
              ) : (
                <EmptyUpload
                  onFile={onFile}
                  onUseLink={() => onSourceChange("link")}
                />
              )}
            </Tabs.Panel>
            <Tabs.Panel id="link" className="p-0">
              {showsModel("link") ? (
                <ModelStatus {...props} />
              ) : (
                <LinkForm
                  onLink={props.onLink}
                  onUseFile={() => onSourceChange("upload")}
                />
              )}
            </Tabs.Panel>
          </Tabs>
          <p className="sr-only" aria-live="polite">
            {modelAnnouncement(model)}
          </p>
        </DropZone>
      </Card.Content>
    </Card>
  );
}

/** Short summary of the model state for the always-mounted live region. */
function modelAnnouncement(model: ModelState): string {
  switch (model.kind) {
    case "uploading":
      return "Uploading";
    case "checking":
      return "Checking the model";
    case "ready":
      return "Ready";
    case "wrong-type":
      return `We can't print ${model.name}`;
    case "too-large":
      return `We can't upload ${model.name}`;
    case "too-big":
      return `It's ${Math.max(...model.file.dimensionsMm)} mm long. The biggest printer near you fits ${LARGEST_PRINTER_MM} mm.`;
    case "has-holes":
      return `The surface has ${model.holes} small holes`;
    default:
      return "";
  }
}

function EmptyUpload({
  onFile,
  onUseLink,
}: {
  onFile: (file: File) => void;
  onUseLink: () => void;
}) {
  async function handleDrop(e: DropEvent) {
    for (const item of e.items) {
      if (item.kind === "file") {
        onFile(await item.getFile());
        return;
      }
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <DropZone.Area onDrop={handleDrop} className="min-h-64">
        <DropZone.Icon>
          <UploadIcon size={28} />
        </DropZone.Icon>
        <DropZone.Label>Drop a 3D model here</DropZone.Label>
        <DropZone.Description>
          STL, 3MF or OBJ · up to <span className="tabular-nums">100 MB</span>
        </DropZone.Description>
        <DropZone.Trigger>Choose file</DropZone.Trigger>
      </DropZone.Area>
      <p className="text-[13px] text-muted">
        Don't have a file?{" "}
        <Link className="text-[13px]" onPress={onUseLink}>
          Paste a link to a model page
        </Link>{" "}
        instead.
      </p>
    </div>
  );
}

function LinkForm({
  onLink,
  onUseFile,
}: {
  onLink: (file: ModelFile) => void;
  onUseFile: () => void;
}) {
  const [value, setValue] = useState("");
  const [invalid, setInvalid] = useState(false);

  return (
    <Form
      className="flex flex-col gap-3"
      validationBehavior="aria"
      onSubmit={(e) => {
        e.preventDefault();
        const file = fileFromLink(value);
        if (file) onLink(file);
        else setInvalid(true);
      }}
    >
      <TextField
        value={value}
        onChange={(v) => {
          setValue(v);
          setInvalid(false);
        }}
        isInvalid={invalid}
        validationBehavior="aria"
        type="url"
      >
        <Label>Link to a model page</Label>
        <Input placeholder="https://www.printables.com/model/…" />
        <Description>
          Links work for public model pages that offer a free STL, 3MF or OBJ
          download.
        </Description>
        <FieldError>
          We couldn't get a model from this page. It may be private or need a
          sign-in. Download the file from the page and upload it instead.
        </FieldError>
      </TextField>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" variant={invalid ? "outline" : "primary"}>
          Use link
        </Button>
        {invalid && (
          <Button variant="outline" onPress={onUseFile}>
            Upload a file instead
          </Button>
        )}
      </div>
    </Form>
  );
}

function ChooseAnotherFile({
  children = "Choose another file",
}: {
  children?: ReactNode;
}) {
  const { openFilePicker } = useDropZonePickerContext();
  return (
    <Button variant="outline" onPress={openFilePicker}>
      {children}
    </Button>
  );
}

function FileRow({ file, action }: { file: ModelFile; action?: ReactNode }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-border px-3.5 py-3">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-default">
        <CubeIcon />
      </span>
      <div className="min-w-0 grow">
        <div className="truncate font-medium">{file.name}</div>
        <div className="font-mono text-[13px] text-muted tabular-nums">
          {formatBytes(file.sizeBytes)} ·{" "}
          <span className="whitespace-nowrap">
            {formatDimensions(file.dimensionsMm)}
          </span>
        </div>
      </div>
      {action}
    </div>
  );
}

/** Everything after a file or link is chosen: progress, checks, problems, ready. */
function ModelStatus({
  model,
  origin,
  onCancel,
  onReset,
  onScale,
  onAcceptHoles,
  title,
  onTitleChange,
  colourHex,
}: Props) {
  const replace =
    origin === "upload" ? (
      <ChooseAnotherFile>Replace</ChooseAnotherFile>
    ) : (
      <Button variant="outline" onPress={onReset}>
        Replace
      </Button>
    );
  const another =
    origin === "upload" ? (
      <ChooseAnotherFile />
    ) : (
      <Button variant="outline" onPress={onReset}>
        Use another link
      </Button>
    );

  return (
    <div className="flex flex-col gap-4">
      {model.kind === "wrong-type" && (
        <>
          <Alert status="danger" role="alert" className="border border-border">
            <Alert.Indicator />
            <Alert.Content>
              <Alert.Title>We can't print {model.name}</Alert.Title>
              <Alert.Description>
                {extensionOf(model.name) === "blend"
                  ? "Export it from Blender as STL, 3MF or OBJ, then upload that file."
                  : "Export it from your 3D app as STL, 3MF or OBJ, then upload that file."}
              </Alert.Description>
            </Alert.Content>
          </Alert>
          <div>{another}</div>
        </>
      )}

      {model.kind === "too-large" && (
        <>
          <Alert status="danger" role="alert" className="border border-border">
            <Alert.Indicator />
            <Alert.Content>
              <Alert.Title>We can't upload {model.name}</Alert.Title>
              <Alert.Description>
                It's{" "}
                <span className="tabular-nums">
                  {formatBytes(model.sizeBytes)}
                </span>
                . Files can be up to{" "}
                <span className="tabular-nums">100 MB</span>.
              </Alert.Description>
            </Alert.Content>
          </Alert>
          <div>{another}</div>
        </>
      )}

      {model.kind === "uploading" && (
        <>
          <div className="flex flex-col gap-2.5 rounded-xl border border-border p-3.5">
            <div className="flex items-center gap-3">
              <div className="min-w-0 grow">
                <div className="truncate font-medium">{model.file.name}</div>
                <div
                  className="font-mono text-[13px] text-muted tabular-nums"
                  aria-live="off"
                >
                  {formatBytes((model.file.sizeBytes * model.progress) / 100)}{" "}
                  of {formatBytes(model.file.sizeBytes)}
                </div>
              </div>
              <Button variant="outline" onPress={onCancel}>
                Cancel
              </Button>
            </div>
            <ProgressBar
              aria-label="Upload progress"
              value={model.progress}
              size="sm"
            >
              <ProgressBar.Track>
                <ProgressBar.Fill />
              </ProgressBar.Track>
            </ProgressBar>
          </div>
          <p className="text-[13px] text-muted">
            Options stay editable while the file uploads. Review unlocks when
            the check finishes.
          </p>
        </>
      )}

      {model.kind === "checking" && (
        <>
          <div className="flex items-center gap-3 rounded-xl border border-border p-3.5">
            <Spinner size="sm" />
            <div>
              <div className="font-medium">Checking the model</div>
              <div className="text-[13px] text-muted">
                Size, holes and whether printers nearby can fit it.
              </div>
            </div>
          </div>
          <p className="text-[13px] text-muted">
            Options stay editable while the file uploads. Review unlocks when
            the check finishes.
          </p>
        </>
      )}

      {model.kind === "too-big" && (
        <>
          <FileRow file={model.file} />
          <Alert status="warning" role="alert" className="border border-border">
            <Alert.Indicator />
            <Alert.Content>
              <Alert.Title>
                It's{" "}
                <span className="tabular-nums">
                  {Math.max(...model.file.dimensionsMm)} mm
                </span>{" "}
                long. The biggest printer near you fits{" "}
                <span className="tabular-nums">{LARGEST_PRINTER_MM} mm</span>.
              </Alert.Title>
              <Alert.Description>
                Scale it down, or split it into parts in your 3D app and upload
                them as one order.
              </Alert.Description>
            </Alert.Content>
          </Alert>
          <div className="flex flex-wrap gap-2">
            <Button onPress={() => onScale(fitPercent(model.file))}>
              Scale to{" "}
              <span className="tabular-nums">{fitPercent(model.file)}%</span>
            </Button>
            {another}
          </div>
        </>
      )}

      {model.kind === "has-holes" && (
        <>
          <FileRow file={model.file} />
          <Alert status="warning" role="alert" className="border border-border">
            <Alert.Indicator />
            <Alert.Content>
              <Alert.Title>
                The surface has{" "}
                <span className="tabular-nums">{model.holes}</span> small holes
              </Alert.Title>
              <Alert.Description>
                Most printing software repairs this on its own, so it will
                usually print fine.
              </Alert.Description>
            </Alert.Content>
          </Alert>
          <div className="flex flex-wrap gap-2">
            <Button onPress={onAcceptHoles}>Continue anyway</Button>
            {origin === "upload" ? (
              <ChooseAnotherFile>Upload a fixed file</ChooseAnotherFile>
            ) : (
              another
            )}
          </div>
        </>
      )}

      {model.kind === "ready" && (
        <>
          <FileRow file={model.file} action={replace} />
          {model.scaledPercent && (
            <p className="text-[13px] text-muted">
              Scaled to{" "}
              <span className="tabular-nums">{model.scaledPercent}%</span> to
              fit printers near you.
            </p>
          )}
          <TextField value={title} onChange={onTitleChange} isRequired>
            <Label>Name</Label>
            <Input />
          </TextField>
          <ModelPreview file={model.file} colourHex={colourHex} />
        </>
      )}
    </div>
  );
}

/** Placeholder well until the three.js preview lands. */
function ModelPreview({
  file,
  colourHex,
}: {
  file: ModelFile;
  colourHex?: string;
}) {
  return (
    <div
      role="img"
      aria-label={`Preview of ${file.name}. A 3D preview is coming soon.`}
      className="relative flex h-64 items-center justify-center rounded-xl bg-default text-muted md:h-[440px]"
    >
      <span style={colourHex ? { color: colourHex } : undefined}>
        <CubeIcon size={120} strokeWidth={1} />
      </span>
      <span className="absolute bottom-3.5 left-3.5 font-mono text-[13px] tabular-nums">
        {formatDimensions(file.dimensionsMm)}
      </span>
      <span className="absolute right-3.5 bottom-3.5 text-[13px]">
        3D preview coming soon
      </span>
    </div>
  );
}
