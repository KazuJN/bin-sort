export type BinId = "yellow" | "green" | "red";

export type BinGuide = {
  id: BinId;
  label: string;
  shortLabel: string;
  tip: string;
  color: string;
  textOn: string;
  displayName: string;
};

export const GREEN: BinGuide = {
  id: "green",
  displayName: "Banana",
  label: "Green bin · FOGO / organics",
  shortLabel: "Green",
  tip: "Food scraps and peels go in the organics bin — not recycling.",
  color: "#2F6B3A",
  textOn: "#F4FBF5",
};

export const YELLOW: BinGuide = {
  id: "yellow",
  displayName: "Bottle",
  label: "Yellow bin · recycling",
  shortLabel: "Yellow",
  tip: "Empty plastic or glass bottles belong in mixed recycling. Lid rules vary by council.",
  color: "#D4A017",
  textOn: "#1A1400",
};

export type ResolvedPrediction = {
  label: string;
  confidence: number;
  bin: BinGuide;
};
