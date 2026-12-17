export type PasswordGeneratorOptions = {
  length: number;
  uppercase: boolean;
  lowercase: boolean;
  numbers: boolean;
  symbols: boolean;
  excludeAmbiguous: boolean;
};

const CHARACTER_GROUPS = {
  uppercase: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
  lowercase: "abcdefghijklmnopqrstuvwxyz",
  numbers: "0123456789",
  symbols: "!@#$%^&*()-_=+[]{};:,.?/",
} satisfies Record<keyof Omit<PasswordGeneratorOptions, "length" | "excludeAmbiguous">, string>;

const AMBIGUOUS_CHARACTERS = new Set("Il1O0");

function secureIndex(maxExclusive: number): number {
  const range = 256;
  const limit = Math.floor(range / maxExclusive) * maxExclusive;
  const value = new Uint8Array(1);
  do {
    crypto.getRandomValues(value);
  } while (value[0] >= limit);
  return value[0] % maxExclusive;
}

export function generatePassword(options: PasswordGeneratorOptions): string {
  if (!Number.isInteger(options.length) || options.length < 8 || options.length > 128) {
    throw new Error("Password length must be between 8 and 128.");
  }

  const groups = Object.entries(CHARACTER_GROUPS)
    .filter(([name]) => options[name as keyof typeof CHARACTER_GROUPS])
    .map(([, characters]) =>
      options.excludeAmbiguous
        ? [...characters].filter((character) => !AMBIGUOUS_CHARACTERS.has(character)).join("")
        : characters
    )
    .filter((characters) => characters.length > 0);

  if (groups.length === 0) {
    throw new Error("Select at least one character type.");
  }
  if (groups.length > options.length) {
    throw new Error("Password length must cover every selected character type.");
  }

  const alphabet = groups.join("");
  const result = groups.map(
    (characters) => characters[secureIndex(characters.length)]
  );

  while (result.length < options.length) {
    result.push(alphabet[secureIndex(alphabet.length)]);
  }

  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = secureIndex(index + 1);
    [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
  }

  return result.join("");
}
