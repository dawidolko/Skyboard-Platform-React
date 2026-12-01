/*
 * Scans tracked files for accidentally committed API keys or private key blocks.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const PATTERNS = [
  { name: 'Groq API key', regex: /\bgsk_[A-Za-z0-9]{20,}\b/ },
  { name: 'OpenAI API key', regex: /\bsk-[A-Za-z0-9]{20,}\b/ },
  { name: 'Anthropic API key', regex: /\bsk-ant-[A-Za-z0-9-]{20,}\b/ },
  { name: 'GitHub token', regex: /\bgh[pousr]_[A-Za-z0-9]{30,}\b/ },
  { name: 'AWS access key', regex: /\bAKIA[0-9A-Z]{16}\b/ },
  { name: 'Google API key', regex: /\bAIza[0-9A-Za-z_-]{35}\b/ },
  { name: 'Private key block', regex: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/ },
];

const SKIP_EXTENSIONS = /\.(png|jpe?g|gif|webp|avif|ico|woff2?|ttf|eot|pdf|zip|gz|mp4|webm|lock)$/i;
const SELF_PATH = 'scripts/check-secrets.mjs';

const files = execFileSync('git', ['ls-files'], { encoding: 'utf8' })
  .split('\n')
  .filter(Boolean)
  .filter((file) => !SKIP_EXTENSIONS.test(file) && file !== SELF_PATH);

const findings = [];

for (const file of files) {
  let contents;
  try {
    contents = readFileSync(file, 'utf8');
  } catch {
    continue;
  }
  for (const pattern of PATTERNS) {
    const match = pattern.regex.exec(contents);
    if (!match) continue;
    const line = contents.slice(0, match.index).split('\n').length;
    findings.push({ file, line, name: pattern.name, sample: match[0] });
  }
}

if (findings.length === 0) {
  console.log(`No credentials found in ${files.length} tracked files.`);
  process.exit(0);
}

console.error('Possible credentials found in tracked files:\n');
for (const finding of findings) {
  console.error(
    `  ${finding.file}:${finding.line}  ${finding.name} (${finding.sample.slice(0, 8)}…)`,
  );
}
process.exit(1);
