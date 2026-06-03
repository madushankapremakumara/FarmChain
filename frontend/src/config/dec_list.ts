export const DEC_LIST = [
  "Dambulla", "Nuwara-Eliya", "Meegoda", "Piliyandala", "Veyangoda",
  "Embilipitiya", "Wellawaya", "Thambuttegama", "Kapuwatte", "Akkareipattu",
  "Keppetipola", "Mawathagama", "Vavuniya", "Norochcholai", "Attanagalla",
  "Galenbidunuwewa", "Tellippalai", "Anamaduwa"
] as const;

export type DECName = typeof DEC_LIST[number];

// Helper function to check if a DEC is valid
export const isValidDEC = (dec: string): dec is DECName => {
  return DEC_LIST.includes(dec as DECName);
};

// Helper to get sorted DEC list (optional, for alphabetical dropdown)
export const getSortedDECs = () => {
  return [...DEC_LIST].sort((a, b) => a.localeCompare(b));
};