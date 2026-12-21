// Validates the stress run inputs, which arrive as environment variables (never interpolated into a
// run step). Each must be a positive integer of 1 to 3 digits without leading zeros.
// Usage: REPEAT_EACH=5 WORKERS=2 node scripts/stress-inputs.ts
// Exits 1 with a `::error::` line that names the input but never echoes its value.
const names = ['REPEAT_EACH', 'WORKERS'];

const invalid = names.filter((name) => !/^[1-9][0-9]{0,2}$/.test(process.env[name] ?? ''));

if (invalid.length > 0) {
  console.log(
    `::error title=Stress inputs::${invalid.join(' and ')} must be a positive integer (1 to 999).`,
  );
  process.exit(1);
}
