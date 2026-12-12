import { Button, Host, Text, TextInput, useNativeState } from "@expo/ui";
import { frame, monospacedDigit } from "@expo/ui/swift-ui/modifiers";
import { customer } from "@mobile/data/mock";
import { useProfile } from "@mobile/data/store";
import { useTRPC } from "@mobile/lib/trpc";
import { useQuery } from "@tanstack/react-query";
import { AppleMaps } from "expo-maps";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { SymbolView, type SymbolViewProps } from "expo-symbols";
import { Card, Chip, colorKit, Typography, useThemeColor } from "heroui-native";
import { useState } from "react";
import { ActivityIndicator, Platform, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const CODE_LENGTH = 6;

type Profile = ReturnType<typeof useProfile>["profile"];

export default function PostalCodeScreen() {
  const { next } = useLocalSearchParams<{ next?: string }>();
  const { profile, isLoaded, setPostalCode } = useProfile();
  const link = useThemeColor("link");

  const header = (
    <Stack.Toolbar placement="left">
      <Stack.Toolbar.Button tintColor={link} onPress={() => router.back()}>
        Cancel
      </Stack.Toolbar.Button>
    </Stack.Toolbar>
  );

  // Wait for the saved code so the form can start with it.
  if (!isLoaded) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        {header}
        <ActivityIndicator accessibilityLabel="Loading your postal code" />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-background">
      {header}
      <PostalCodeForm
        profile={profile}
        next={next}
        setPostalCode={setPostalCode}
      />
    </View>
  );
}

function PostalCodeForm({
  profile,
  next,
  setPostalCode,
}: {
  profile: Profile;
  next?: string;
  setPostalCode: ReturnType<typeof useProfile>["setPostalCode"];
}) {
  const trpc = useTRPC();
  const insets = useSafeAreaInsets();
  const [
    accent,
    foreground,
    danger,
    field,
    fieldForeground,
    fieldPlaceholder,
    fieldBorder,
  ] = useThemeColor([
    "accent",
    "default-foreground",
    "danger",
    "field",
    "field-foreground",
    "field-placeholder",
    "field-border",
  ]);

  const [code, setCode] = useState(profile?.postalCode ?? "");
  // The field's own text, trimmed to 6 digits as the customer types. Expo UI's
  // maxLength drops the change event for the last allowed character, so the
  // limit is applied here instead.
  const fieldText = useNativeState(profile?.postalCode ?? "");
  /** Set when the customer submits before typing all 6 digits. */
  const [isIncomplete, setIsIncomplete] = useState(false);
  const isComplete = code.length === CODE_LENGTH;

  const lookup = useQuery({
    ...trpc.areaForPostalCode.queryOptions({ postalCode: code }),
    enabled: isComplete,
  });
  const area = isComplete ? lookup.data : undefined;

  const error = isIncomplete
    ? "Enter all 6 digits of your postal code."
    : !isComplete
      ? undefined
      : lookup.isError
        ? "We couldn’t check this postal code. Check your connection and try again."
        : lookup.data === null
          ? `We can’t find ${code} in Singapore. Check the number and try again.`
          : undefined;

  const checkComplete = () => {
    if (code.length > 0 && !isComplete) setIsIncomplete(true);
  };

  const save = () => {
    if (!area) return;
    setPostalCode(code, area);
    // Close this root modal first, then open choose makers inside the Cart
    // tab's stack. The router queue resolves the push after the modal closes,
    // so Cart stays underneath and no second tab navigator is created.
    router.back();
    if (next === "choose") router.push("/cart/choose-owners");
  };

  const rows: { key: string; symbol: SymbolViewProps["name"]; text: string }[] =
    [
      {
        key: "area",
        symbol: { ios: "mappin", android: "location_on" },
        text: area
          ? `Makers you pick see your area (${area}) and distance.`
          : "Makers you pick see your area and distance.",
      },
      {
        key: "name",
        symbol: { ios: "person", android: "person" },
        text: "The maker who accepts also sees your first name.",
      },
      {
        key: "street",
        symbol: { ios: "lock", android: "lock" },
        text: "Nobody sees your street or unit.",
      },
    ];

  const hasMap = Platform.OS === "ios";

  return (
    <>
      {hasMap ? (
        <View
          pointerEvents="none"
          accessible={false}
          importantForAccessibility="no-hide-descendants"
          accessibilityElementsHidden
          className="h-40 border-b border-border"
        >
          <AppleMaps.View
            style={{ flex: 1 }}
            cameraPosition={{ coordinates: customer.location, zoom: 13.4 }}
            uiSettings={{
              compassEnabled: false,
              myLocationButtonEnabled: false,
              scaleBarEnabled: false,
              togglePitchEnabled: false,
            }}
            properties={{
              pointsOfInterest: { including: [] },
              selectionEnabled: false,
            }}
            circles={[
              {
                id: "your-area",
                center: customer.location,
                radius: 550,
                color: colorKit.setAlpha(accent, 0.16).hex(),
                lineColor: colorKit.setAlpha(accent, 0.6).hex(),
                lineWidth: 2,
              },
            ]}
          />
        </View>
      ) : null}
      <ScrollView
        contentInsetAdjustmentBehavior={hasMap ? "never" : "automatic"}
        keyboardShouldPersistTaps="handled"
        className="bg-background"
        contentContainerClassName="p-4 gap-5"
      >
        <View className="gap-2">
          <Typography.Heading type="h2" accessibilityRole="header">
            Where will you{" "}
            <Typography.Heading type="h2" className="text-link">
              collect
            </Typography.Heading>
            ?
          </Typography.Heading>
          <Typography.Paragraph color="muted">
            Makers are people near you with a 3D printer. We sort them by how
            far they are from you. Prints are self-collect.
          </Typography.Paragraph>
        </View>

        <View className="gap-2">
          <Typography
            type="body-xs"
            weight="semibold"
            color="muted"
            className="uppercase tracking-wider"
          >
            Postal code
          </Typography>
          <View
            className="min-h-16 flex-row items-center gap-2 rounded-xl px-4"
            style={{
              backgroundColor: field,
              borderWidth: error ? 2 : 1,
              borderColor: error ? danger : fieldBorder,
            }}
          >
            <Host
              matchContents={{ vertical: true }}
              seedColor={accent}
              style={{ flex: 1 }}
            >
              <TextInput
                value={fieldText}
                onChangeText={(text) => {
                  const digits = text.replace(/\D/g, "").slice(0, CODE_LENGTH);
                  if (digits !== text) fieldText.set(digits);
                  setCode(digits);
                  setIsIncomplete(false);
                }}
                onSubmitEditing={checkComplete}
                onBlur={checkComplete}
                autoFocus={!profile}
                keyboardType="number-pad"
                autoComplete="postal-code"
                placeholder="520123"
                accessibilityLabel="Postal code"
                placeholderTextColor={fieldPlaceholder}
                selectionColor={accent}
                cursorColor={accent}
                style={{ width: "100%", paddingVertical: 12 }}
                textStyle={{
                  color: fieldForeground,
                  fontSize: 28,
                  fontWeight: "600",
                  letterSpacing: 2,
                }}
                modifiers={Platform.OS === "ios" ? [monospacedDigit()] : []}
              />
            </Host>
            {isComplete && lookup.isFetching ? (
              <ActivityIndicator accessibilityLabel="Finding your area" />
            ) : area ? (
              <Chip
                size="sm"
                variant="secondary"
                color="default"
                accessibilityLabel={`Area found: ${area}`}
              >
                <SymbolView
                  name={{ ios: "checkmark", android: "check" }}
                  size={12}
                  weight="bold"
                  tintColor={foreground}
                  accessible={false}
                />
                <Chip.Label>{area}</Chip.Label>
              </Chip>
            ) : null}
          </View>
          {error ? (
            <Typography
              type="body-sm"
              className="text-danger"
              accessibilityLiveRegion="polite"
              accessibilityRole="alert"
            >
              {error}
            </Typography>
          ) : null}
        </View>

        <Card accessibilityLabel="Who sees what">
          <Card.Body className="gap-3">
            <Typography weight="semibold">Who sees what</Typography>
            {rows.map((row) => (
              <View key={row.key} className="flex-row items-center gap-3">
                <View
                  accessible={false}
                  className="size-8 items-center justify-center rounded-lg bg-default"
                >
                  <SymbolView
                    name={row.symbol}
                    size={16}
                    tintColor={foreground}
                  />
                </View>
                <Typography type="body-sm" className="flex-1">
                  {row.text}
                </Typography>
              </View>
            ))}
          </Card.Body>
        </Card>

        <Typography type="body-sm" color="muted">
          Saved to your profile. Change it any time in Account.
        </Typography>
      </ScrollView>

      <View
        className="bg-background px-4 pt-3"
        style={{ paddingBottom: insets.bottom + 12 }}
      >
        <Host
          matchContents={{ vertical: true }}
          seedColor={accent}
          style={{ width: "100%" }}
        >
          <Button variant="filled" disabled={!area} onPress={save}>
            <Text
              style={{ width: "100%" }}
              modifiers={
                Platform.OS === "ios" ? [frame({ maxWidth: Infinity })] : []
              }
            >
              {next === "choose" ? "Show makers near me" : "Save"}
            </Text>
          </Button>
        </Host>
      </View>
    </>
  );
}
