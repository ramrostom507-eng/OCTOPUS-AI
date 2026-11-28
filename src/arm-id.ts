const arabicMap: Record<string, string> = {
  "ا":"a","أ":"a","إ":"i","آ":"a","ء":"","ؤ":"w","ئ":"y","ب":"b","ت":"t","ث":"th",
  "ج":"j","ح":"h","خ":"kh","د":"d","ذ":"dh","ر":"r","ز":"z","س":"s","ش":"sh",
  "ص":"s","ض":"d","ط":"t","ظ":"z","ع":"a","غ":"gh","ف":"f","ق":"q","ك":"k",
  "ل":"l","م":"m","ن":"n","ه":"h","و":"w","ي":"y","ى":"a","ة":"h"
};

/** Build a stable, URL-safe arm ID, including for Arabic-only names. */
export function createArmId(name: string, fallback: string): string {
  const transliterated = Array.from(name.normalize("NFKD"))
    .filter((char) => !/[\u064B-\u065F\u0670\u0640]/u.test(char))
    .map((char) => arabicMap[char] ?? char)
    .join("")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 55)
    .replace(/-+$/g, "");
  return transliterated || `arm-${fallback.replace(/[^a-zA-Z0-9]/g, "").slice(0, 8).toLowerCase()}`;
}
