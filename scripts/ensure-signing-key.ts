// Makes sure the git-ignored env file holds a Jwt__SigningKey, generating one on first use.
// Usage: node scripts/ensure-signing-key.ts [env-file]   (default: .env in the current folder)
// The key is never printed. Erasable TypeScript syntax only, so Node runs it directly.
import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const NAME = 'Jwt__SigningKey';
const envFile = process.argv[2] ?? '.env';

try {
  const current = existsSync(envFile) ? readFileSync(envFile, 'utf8') : '';
  const eol = current.includes('\r\n') ? '\r\n' : '\n';
  const lines = current.split('\n');
  const index = lines.findIndex((line) => line.startsWith(`${NAME}=`));
  const existing = index === -1 ? undefined : lines[index]?.slice(NAME.length + 1).trim();

  if (existing) {
    console.log(`${NAME} already set in ${envFile}`);
  } else {
    const entry = `${NAME}=${randomBytes(48).toString('base64')}`;
    if (index !== -1) {
      lines[index] = lines[index]?.endsWith('\r') ? `${entry}\r` : entry;
      writeFileSync(envFile, lines.join('\n'));
    } else {
      const separator = current === '' || current.endsWith('\n') ? '' : eol;
      writeFileSync(envFile, `${current}${separator}${entry}${eol}`);
    }
    console.log(`${NAME} written to ${envFile}`);
  }
} catch (error) {
  console.error(`Could not update ${envFile}: ${error instanceof Error ? error.message : error}`);
  process.exit(1);
}
