import { useSettings } from "@getpaseo/plugin/client";
import type { PluginSurfaceProps } from "@getpaseo/plugin/client";
import {
  SettingsAction,
  SettingsCard,
  SettingsRow,
  SettingsSection,
  SettingsSelect,
  SettingsSwitch,
  TextInput,
} from "@getpaseo/plugin/client/ui";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { DEFAULT_SETTINGS, typesetSettings, usesScriptTitles, type TypesetSettings } from "../shared/settings";
import { BODY_FONTS, EDITIONS, editionPatch } from "./presets";
import { GROUPS, LiveSample, Specimen, SpecimenFonts, type Group } from "./web";
import { diagnose } from "./stylesheet";

const SWITCHES = {
  Text: [["headings", "Styled headings"], ["compactParagraphs", "Compact paragraphs"]],
  "Quotes & tables": [["pullQuotes", "Pull quotes"]],
  Conversation: [["userDeck", "Unboxed messages"], ["quietTools", "Quiet tool notes"], ["creditFooter", "Muted footer"]],
} as const;

const SMOOTHING_OPTIONS = [
  { value: "app", label: "Whole app" },
  { value: "chat", label: "Chat only" },
  { value: "off", label: "Off (Paseo default)" },
] as const;

const LINE_HEIGHT_OPTIONS = [
  { value: "default", label: "Paseo default" },
  { value: "1.5", label: "1.5" },
  { value: "1.6", label: "1.6" },
  { value: "1.7", label: "1.7" },
] as const;

const TITLE_STYLE_OPTIONS = [
  { value: "inherit", label: "Use chat font" },
  { value: "serif", label: "Editorial serif" },
  { value: "fraunces", label: "Fraunces" },
  { value: "plex", label: "IBM Plex Serif" },
  { value: "manuscript", label: "Courgette + Cormorant Garamond" },
  { value: "script", label: "Chancery (system font)" },
  { value: "courgette", label: "Courgette (bundled)" },
] as const;

const DROP_CAP_OPTIONS = [
  { value: "plain", label: "Plain (bold chat font)" },
  { value: "illuminated", label: "Fraktur (ornate blackletter)" },
  { value: "gotisch", label: "Gotisch (readable blackletter)" },
  { value: "uncial", label: "Uncial (manuscript capitals)" },
] as const;

const FONT_PRESETS = [
  { value: "", label: "Interface font" },
  { value: BODY_FONTS.editorial, label: "Source Serif 4" },
  { value: BODY_FONTS.journal, label: "IBM Plex Sans" },
  { value: BODY_FONTS.manuscript, label: "EB Garamond" },
  { value: 'Charter, "Iowan Old Style", Georgia, serif', label: "Charter" },
  { value: '"Iowan Old Style", Charter, Georgia, serif', label: "Iowan Old Style" },
  { value: "ui-serif, \"New York\", Charter, Georgia, serif", label: "New York" },
  { value: "Georgia, serif", label: "Georgia" },
  { value: '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Helvetica Neue", sans-serif', label: "System sans" },
] as const;

export function TypesetSettingsPage({ theme }: PluginSurfaceProps) {
  const settings = useSettings(typesetSettings);
  const values: TypesetSettings = settings.status === "ready" ? settings.values : DEFAULT_SETTINGS;
  const [group, setGroup] = useState<Group>("Text");
  const [fontDraft, setFontDraft] = useState<string | null>(null);
  const [diag, setDiag] = useState<ReturnType<typeof diagnose> | null>(null);

  useEffect(() => {
    setDiag(values.debug ? diagnose() : null);
  }, [values]);

  const ready = settings.status === "ready" && !settings.saving;
  const update = (patch: Partial<TypesetSettings>) => {
    if (!ready) return;
    void settings.save({ ...settings.values, ...patch }, settings.revision);
  };

  const presetValue = FONT_PRESETS.find((p) => p.value === values.chatFont)?.value ?? "custom";
  const presetOptions = [
    ...FONT_PRESETS.map((p) => ({ value: p.value === "" ? "interface" : p.value, label: p.label })),
    ...(presetValue === "custom" ? [{ value: "custom", label: "Custom" }] : []),
  ];

  const fontValue = fontDraft ?? values.chatFont;
  const canApplyFont = ready && fontValue.trim() !== values.chatFont;
  const applyFont = () => {
    if (!canApplyFont) return;
    update({ chatFont: fontValue.trim() });
    setFontDraft(null);
  };
  const scriptTitles = usesScriptTitles(values.titleStyle);
  const { colors } = theme;
  const muted = { color: colors.foregroundMuted, fontSize: 12 };

  if (settings.status === "loading") return <Text style={muted}>Loading reading settings…</Text>;

  return (
    <ScrollView contentContainerStyle={{ width: "100%", maxWidth: 720, gap: 16, paddingBottom: 32 }}>
      {settings.status === "error" || settings.status === "invalid" ? (
        <Text style={{ color: theme.colors.statusDanger }}>{settings.error}</Text>
      ) : null}

      {settings.saveError ? <Text style={{ color: colors.statusDanger }}>{settings.saveError}</Text> : null}
      <SettingsSection title="Reading style">
        <SpecimenFonts />
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {EDITIONS.map(({ value, label, hint }) => {
            const selected = values.edition === value;
            return (
              <Pressable
                key={value}
                accessibilityRole="radio"
                accessibilityLabel={label}
                accessibilityState={{ checked: selected, disabled: !ready }}
                disabled={!ready}
                onPress={() => {
                  setFontDraft(null);
                  update(editionPatch(value));
                }}
                style={({ pressed }) => ({
                  flexBasis: value === "classic" ? "100%" : 160, flexGrow: 1, gap: 10,
                  borderRadius: 12, padding: 12, borderWidth: 1, opacity: pressed ? 0.7 : 1,
                  backgroundColor: selected ? colors.surface0 : "transparent",
                  borderColor: selected ? colors.foreground : colors.border,
                })}
              >
                <Text style={{ color: colors.foreground, fontSize: 13, fontWeight: "600" }}>
                  {selected ? "● " : "○ "}{label}
                </Text>
                {value === "classic" ? null : <Specimen edition={value} color={colors.foreground} />}
                <Text style={muted}>{hint}</Text>
              </Pressable>
            );
          })}
        </View>
        <SettingsCard>
          <SettingsSelect
            label="Reading width"
            hint="Shorter lines for text. Tables, diagrams and code keep their space."
            value={values.readingWidth}
            options={[
              { value: "full", label: "Full width" },
              { value: "58", label: "Compact · 58 characters" },
              { value: "72", label: "Comfortable · 72 characters" },
              { value: "88", label: "Relaxed · 88 characters" },
            ] as const}
            onValueChange={(readingWidth) => update({ readingWidth })}
            disabled={!ready}
          />
        </SettingsCard>
      </SettingsSection>

      <SettingsSection title="Live preview">
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {GROUPS.map((name) => (
            <Pressable
              key={name}
              accessibilityRole="tab"
              accessibilityState={{ selected: group === name }}
              onPress={() => setGroup(name)}
              style={{
                borderRadius: 16, paddingHorizontal: 12, paddingVertical: 7,
                backgroundColor: group === name ? colors.foreground : "transparent",
              }}
            >
              <Text style={{ color: group === name ? colors.surface0 : colors.foregroundMuted, fontSize: 13 }}>
                {name}
              </Text>
            </Pressable>
          ))}
        </View>
        <SettingsCard>
          <LiveSample group={group} theme={theme} />
        </SettingsCard>
        <SettingsCard>
          {SWITCHES[group].map(([key, label]) => (
            <SettingsSwitch
              key={key}
              label={label}
              value={values[key]}
              onValueChange={(enabled) => update({ [key]: enabled })}
              disabled={!ready}
            />
          ))}
          {group === "Quotes & tables" ? (
            <SettingsSelect
              label="Table style"
              value={values.financialTables ? values.tableStyle : "default"}
              options={[
                { value: "default", label: "Paseo default" },
                { value: "ruled", label: "Ruled" },
                { value: "striped", label: "Striped" },
                { value: "grid", label: "Grid" },
              ] as const}
              onValueChange={(tableStyle) => update(tableStyle === "default"
                ? { financialTables: false }
                : { financialTables: true, tableStyle })}
              disabled={!ready}
            />
          ) : null}
          {group === "Text" ? (
            <SettingsSelect
              label="Heading font"
              value={values.titleStyle}
              options={TITLE_STYLE_OPTIONS}
              onValueChange={(titleStyle) => update({ titleStyle })}
              disabled={!ready}
            />
          ) : null}
          {group === "Text" ? (
            <SettingsSelect
              label="Drop cap"
              hint={scriptTitles ? "Script headings support plain initials only." : undefined}
              value={!values.dropCap ? "off" : scriptTitles ? "plain" : values.dropCapStyle}
              options={[
                { value: "off", label: "Off" },
                ...(scriptTitles ? DROP_CAP_OPTIONS.slice(0, 1) : DROP_CAP_OPTIONS),
              ]}
              onValueChange={(style) => update(style === "off"
                ? { dropCap: false }
                : { dropCap: true, dropCapStyle: style })}
              disabled={!ready}
            />
          ) : null}
        </SettingsCard>
      </SettingsSection>

      <SettingsSection title="Rendering">
        <SettingsCard>
          <SettingsSelect
            label="Font smoothing"
            hint="Make light text look a little heavier on macOS."
            value={values.smoothing}
            options={SMOOTHING_OPTIONS}
            onValueChange={(smoothing) => update({ smoothing })}
            disabled={!ready}
          />
          <SettingsSwitch
            label="Fine-tune lettering"
            hint="Let the font adjust letter shapes and spacing. Code stays unchanged."
            value={values.typography}
            onValueChange={(typography) => update({ typography })}
            disabled={!ready}
          />
        </SettingsCard>
      </SettingsSection>

      <SettingsSection title="Chat prose">
        <SettingsCard>
          <SettingsSelect
            label="Chat font"
            hint="Applies to chat messages and Markdown previews only. Sidebar, tabs and code blocks keep their fonts."
            value={presetValue === "" ? "interface" : presetValue}
            options={presetOptions}
            onValueChange={(value) => {
              if (value === "custom") return;
              setFontDraft(null);
              update({ chatFont: value === "interface" ? "" : value });
            }}
            disabled={!ready}
          />
          <View style={{
            padding: 16,
            flexDirection: "row",
            flexWrap: "wrap",
            alignItems: "center",
            gap: 12,
          }}>
            <View style={{ flexBasis: 200, flexGrow: 1, flexShrink: 1, gap: 3 }}>
              <Text style={{ color: colors.foreground, fontSize: 14, fontWeight: "500" }}>
                Custom font list
              </Text>
              <Text style={muted}>Comma-separated, e.g. Newsreader, Charter, serif.</Text>
            </View>
            <View style={{
              flexBasis: 280,
              flexGrow: 1,
              flexShrink: 1,
              flexDirection: "row",
              alignItems: "center",
              gap: 8,
            }}>
              <TextInput
                accessibilityLabel="Custom font list"
                value={fontValue}
                placeholder="Interface font"
                placeholderTextColor={colors.foregroundMuted}
                autoCapitalize="none"
                autoCorrect={false}
                editable={ready}
                onChangeText={setFontDraft}
                onSubmitEditing={applyFont}
                style={{
                  flex: 1,
                  minWidth: 0,
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                  borderRadius: 8,
                  backgroundColor: colors.surface2,
                  color: colors.foreground,
                  fontSize: 14,
                }}
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Apply custom font"
                accessibilityState={{ disabled: !canApplyFont }}
                disabled={!canApplyFont}
                onPress={applyFont}
                style={({ pressed }) => ({
                  borderWidth: 1,
                  borderColor: colors.border,
                  borderRadius: 999,
                  paddingHorizontal: 12,
                  paddingVertical: 7,
                  opacity: !canApplyFont || pressed ? 0.55 : 1,
                })}
              >
                <Text style={{ color: colors.foreground, fontSize: 14 }}>Apply</Text>
              </Pressable>
            </View>
          </View>
          <SettingsSelect
            label="Line height"
            value={values.chatLineHeight}
            options={LINE_HEIGHT_OPTIONS}
            onValueChange={(chatLineHeight) => update({ chatLineHeight })}
            disabled={!ready}
          />
          <SettingsSwitch
            label="Old-style numerals"
            hint="Let numbers blend in with lowercase letters when the font supports it."
            value={values.oldstyleNumerals}
            onValueChange={(oldstyleNumerals) => update({ oldstyleNumerals })}
            disabled={!ready}
          />
        </SettingsCard>
      </SettingsSection>



      <SettingsSection title="Advanced">
        <SettingsCard>
          <SettingsSwitch
            label="Debug"
            hint="Show stylesheet and chat diagnostics"
            value={values.debug}
            onValueChange={(debug) => update({ debug })}
            disabled={!ready}
          />
          <SettingsAction
            label="Reset to defaults"
            actionLabel="Reset"
            disabled={!ready}
            onPress={() => {
              setFontDraft(null);
              void settings.reset();
            }}
          />
        </SettingsCard>
      </SettingsSection>

      {values.debug && diag ? (
        <SettingsSection title="Debug">
          <SettingsCard>
            <SettingsRow
              label="Stylesheet"
              hint={diag.web
                ? [
                    diag.installed ? "Installed" : "Not installed",
                    `host font rule ${diag.hostFontRule ? "present" : "absent"}`,
                  ].join(" · ")
                : "Not available on this platform (iOS/Android)"}
            />
            <SettingsRow
              label="Matched chat elements"
              hint={`${diag.assistantMessages} assistant · ${diag.userMessages} user · ${diag.markdownPreviews} Markdown previews`}
            />
            <SettingsRow
              label="Matched article elements"
              hint={[
                `${diag.headings} headings`,
                `${diag.blockquotes} quotes`,
                `${diag.tables} tables`,
                `${diag.toolRows} tool rows`,
                `${diag.turnFooters} footers`,
              ].join(" · ")}
            />
            <SettingsAction
              label="Refresh diagnostics"
              hint="Counts only currently mounted elements"
              actionLabel="Refresh"
              onPress={() => setDiag(diagnose())}
            />
          </SettingsCard>
        </SettingsSection>
      ) : null}
      <View>
        <Text style={muted}>Changes apply to desktop and web. Mobile text stays the same.</Text>
      </View>
    </ScrollView>
  );
}
