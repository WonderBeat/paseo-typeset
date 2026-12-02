import { useSettings } from "@getpaseo/plugin/client";
import type { PluginSurfaceProps } from "@getpaseo/plugin/client";
import {
  SettingsAction,
  SettingsInput,
  SettingsRow,
  SettingsSection,
  SettingsSelect,
  SettingsSwitch,
} from "@getpaseo/plugin/client/ui";
import { useEffect, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { DEFAULT_SETTINGS, typesetSettings, type TypesetSettings } from "../shared/settings";
import { applyTypeset, diagnose } from "./stylesheet";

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

const PARAGRAPH_OPTIONS = [
  { value: "modern", label: "Modern (space between)" },
  { value: "print", label: "Print (first-line indent)" },
] as const;

const DROP_CAP_OPTIONS = [
  { value: "plain", label: "Plain (bold chat font)" },
  { value: "illuminated", label: "Fraktur (ornate blackletter)" },
  { value: "gotisch", label: "Gotisch (readable blackletter)" },
  { value: "uncial", label: "Uncial (manuscript capitals)" },
] as const;

const FONT_PRESETS = [
  { value: "", label: "Interface font" },
  { value: 'Charter, "Iowan Old Style", Georgia, serif', label: "Charter" },
  { value: '"Iowan Old Style", Charter, Georgia, serif', label: "Iowan Old Style" },
  { value: "ui-serif, \"New York\", Charter, Georgia, serif", label: "New York" },
  { value: "Georgia, serif", label: "Georgia" },
  { value: '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Helvetica Neue", sans-serif', label: "System sans" },
] as const;

export function TypesetSettingsPage({ theme }: PluginSurfaceProps) {
  const settings = useSettings(typesetSettings);
  const values: TypesetSettings = settings.status === "ready" ? settings.values : DEFAULT_SETTINGS;
  const [fontDraft, setFontDraft] = useState<string | null>(null);
  const [diag, setDiag] = useState(diagnose);

  // Keep the live stylesheet in step with whatever the page shows.
  useEffect(() => {
    if (settings.status === "ready") {
      applyTypeset(settings.values);
      setDiag(diagnose());
    }
  }, [settings.status, settings.status === "ready" ? settings.values : null]);

  const ready = settings.status === "ready";
  const update = (patch: Partial<TypesetSettings>) => {
    if (settings.status !== "ready") return;
    const revision = settings.revision;
    const next = { ...settings.values, ...patch };
    applyTypeset(next);
    void settings.save(next, revision);
  };

  const presetValue = FONT_PRESETS.find((p) => p.value === values.chatFont)?.value ?? "custom";
  const presetOptions = [
    ...FONT_PRESETS.map((p) => ({ value: p.value === "" ? "interface" : p.value, label: p.label })),
    ...(presetValue === "custom" ? [{ value: "custom", label: "Custom" }] : []),
  ];

  const muted = { color: theme.colors.foregroundMuted, fontSize: 12 };

  return (
    <ScrollView contentContainerStyle={{ gap: 24, paddingBottom: 32 }}>
      {settings.status === "error" || settings.status === "invalid" ? (
        <Text style={{ color: theme.colors.statusDanger }}>{settings.error}</Text>
      ) : null}

      <SettingsSection title="Rendering">
        <SettingsSelect
          label="Font smoothing"
          hint="Paseo forces grayscale antialiasing, which thins light text on dark themes. This restores macOS stroke darkening."
          value={values.smoothing}
          options={SMOOTHING_OPTIONS}
          onValueChange={(smoothing) => update({ smoothing })}
          disabled={!ready}
        />
        <SettingsSwitch
          label="Typographic features"
          hint="Kerning, ligatures, optical sizing and optimizeLegibility on non-code text"
          value={values.typography}
          onValueChange={(typography) => update({ typography })}
          disabled={!ready}
        />
      </SettingsSection>

      <SettingsSection title="Chat prose">
        <SettingsSelect
          label="Chat font"
          hint="Applies to chat messages and Markdown previews only. Sidebar, tabs and code keep their fonts."
          value={presetValue === "" ? "interface" : presetValue}
          options={presetOptions}
          onValueChange={(value) => {
            if (value === "custom") return;
            setFontDraft(null);
            update({ chatFont: value === "interface" ? "" : value });
          }}
          disabled={!ready}
        />
        <SettingsInput
          key={`font-${values.chatFont}`}
          label="Custom font list"
          hint="CSS font-family list, e.g. Newsreader, Charter, serif"
          initialValue={values.chatFont}
          placeholder="Interface font"
          onChangeText={setFontDraft}
          disabled={!ready}
        />
        <SettingsAction
          label="Apply custom font"
          actionLabel="Apply"
          disabled={!ready || fontDraft === null || fontDraft === values.chatFont}
          onPress={() => {
            if (fontDraft === null) return;
            update({ chatFont: fontDraft.trim() });
            setFontDraft(null);
          }}
        />
        <SettingsSelect
          label="Line height"
          value={values.chatLineHeight}
          options={LINE_HEIGHT_OPTIONS}
          onValueChange={(chatLineHeight) => update({ chatLineHeight })}
          disabled={!ready}
        />
        <SettingsSwitch
          label="Old-style numerals"
          hint="Book-style figures that sit at lowercase height. Needs a font that has them (Charter, Iowan, Georgia do)."
          value={values.oldstyleNumerals}
          onValueChange={(oldstyleNumerals) => update({ oldstyleNumerals })}
          disabled={!ready}
        />
      </SettingsSection>

      <SettingsSection title="Newspaper">
        <SettingsSwitch
          label="Article headings"
          hint="Heavier, tighter headings; level 4-6 become small-caps section kickers"
          value={values.headings}
          onValueChange={(headings) => update({ headings })}
          disabled={!ready}
        />
        <SettingsSelect
          label="Paragraphs"
          value={values.paragraphStyle}
          options={PARAGRAPH_OPTIONS}
          onValueChange={(paragraphStyle) => update({ paragraphStyle })}
          disabled={!ready}
        />
        <SettingsSwitch
          label="Drop cap"
          hint="Opening paragraph after the first main heading of an assistant reply"
          value={values.dropCap}
          onValueChange={(dropCap) => update({ dropCap })}
          disabled={!ready}
        />
        <SettingsSelect
          label="Drop cap style"
          hint="Decorative initials use embedded SIL OFL fonts: UnifrakturMaguntia, Grenze Gotisch, Uncial Antiqua"
          value={values.dropCapStyle}
          options={DROP_CAP_OPTIONS}
          onValueChange={(dropCapStyle) => update({ dropCapStyle })}
          disabled={!ready || !values.dropCap}
        />
        <SettingsSwitch
          label="Pull-quote blockquotes"
          hint="Larger italic text with a left rule"
          value={values.pullQuotes}
          onValueChange={(pullQuotes) => update({ pullQuotes })}
          disabled={!ready}
        />
        <SettingsSwitch
          label="Financial-page tables"
          hint="Hairline rules, no fills, digits aligned in columns"
          value={values.financialTables}
          onValueChange={(financialTables) => update({ financialTables })}
          disabled={!ready}
        />
        <SettingsSwitch
          label="Your messages as subheadings"
          hint="Smaller, italic and muted, without the bubble"
          value={values.userDeck}
          onValueChange={(userDeck) => update({ userDeck })}
          disabled={!ready}
        />
        <SettingsSwitch
          label="Quiet tool and Thinking rows"
          hint="Muted sans metadata; full strength on hover"
          value={values.quietTools}
          onValueChange={(quietTools) => update({ quietTools })}
          disabled={!ready}
        />
        <SettingsSwitch
          label="Credit-line turn footer"
          hint="Small, muted time and metrics; full strength on hover"
          value={values.creditFooter}
          onValueChange={(creditFooter) => update({ creditFooter })}
          disabled={!ready}
        />
      </SettingsSection>

      <SettingsSection title="Status">
        <SettingsRow
          label="Stylesheet"
          hint={
            diag.web
              ? `${diag.installed ? "Installed" : "Not installed"} · host font rule ${diag.hostFontRule ? "present" : "absent"}`
              : "Not available on this platform (iOS/Android)"
          }
        />
        <SettingsRow
          label="Matched chat elements"
          hint={`${diag.assistantMessages} assistant · ${diag.userMessages} user · ${diag.markdownPreviews} Markdown previews (counts what is mounted now)`}
        />
        <SettingsRow
          label="Matched article elements"
          hint={`${diag.headings} headings · ${diag.blockquotes} quotes · ${diag.tables} tables · ${diag.toolRows} tool rows · ${diag.turnFooters} footers`}
        />
        <SettingsAction label="Refresh status" actionLabel="Refresh" onPress={() => setDiag(diagnose())} />
        <SettingsAction
          label="Reset to defaults"
          actionLabel="Reset"
          disabled={!ready}
          onPress={() => {
            setFontDraft(null);
            void settings.reset();
          }}
        />
      </SettingsSection>
      <View>
        <Text style={muted}>Desktop and web only. Uses an injected stylesheet, so a Paseo update can change what it matches.</Text>
      </View>
    </ScrollView>
  );
}
