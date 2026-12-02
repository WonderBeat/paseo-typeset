import { GRENZE_TTF_BASE64 } from "./grenze";
import { MAGUNTIA_TTF_BASE64 } from "./maguntia";
import { UNCIAL_TTF_BASE64 } from "./uncial";

export interface InitialFace {
  family: string;
  base64: string;
  /** font-weight range for variable fonts, or a single weight. */
  weightRange: string;
  weight: number;
  /** Per-face tuning: each design has different cap height and side bearings. */
  fontSize: string;
  lineHeight: string;
  padding: string;
}

export const INITIAL_FACES = {
  fraktur: {
    family: "Typeset Initials Fraktur",
    base64: MAGUNTIA_TTF_BASE64,
    weightRange: "400",
    weight: 400,
    fontSize: "4.6em",
    lineHeight: "0.78",
    padding: "0.04em 0.1em 0 0",
  },
  gotisch: {
    family: "Typeset Initials Gotisch",
    base64: GRENZE_TTF_BASE64,
    weightRange: "100 900",
    weight: 700,
    fontSize: "4.1em",
    lineHeight: "0.8",
    padding: "0.04em 0.1em 0 0",
  },
  uncial: {
    family: "Typeset Initials Uncial",
    base64: UNCIAL_TTF_BASE64,
    weightRange: "400",
    weight: 400,
    fontSize: "3.6em",
    lineHeight: "0.86",
    padding: "0.06em 0.12em 0 0",
  },
} satisfies Record<string, InitialFace>;
