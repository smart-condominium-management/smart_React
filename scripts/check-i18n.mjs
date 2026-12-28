import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

const ROOT = process.cwd();
const SRC_DIR = path.join(ROOT, 'src');
const EN_JSON_PATH = path.join(SRC_DIR, 'i18n', 'en.json');
const AM_JSON_PATH = path.join(SRC_DIR, 'i18n', 'am.json');
const OM_JSON_PATH = path.join(SRC_DIR, 'i18n', 'om.json');
const ENUMS_PATH = path.join(SRC_DIR, 'shared', 'enums.ts');

const UI_TEXT_PROPS = new Set([
  'title',
  'subtitle',
  'label',
  'placeholder',
  'aria-label',
  'reason',
  'alt',
  'emptyTitle',
  'emptyDescription',
  'confirmLabel',
  'cancelLabel',
  'description',
  'message',
  'retryLabel',
  'loadingMessage',
  'wakingMessage',
  'unavailableLabel',
]);

const enDict = JSON.parse(fs.readFileSync(EN_JSON_PATH, 'utf8'));
const amDict = JSON.parse(fs.readFileSync(AM_JSON_PATH, 'utf8'));
const omDict = JSON.parse(fs.readFileSync(OM_JSON_PATH, 'utf8'));

function resolveKey(dict, key) {
  const parts = key.split('.');
  let current = dict;
  for (const part of parts) {
    if (current && typeof current === 'object' && part in current) {
      current = current[part];
    } else {
      return null;
    }
  }
  return typeof current === 'string' ? current : null;
}

function collectLeafKeys(obj, prefix = '', out = []) {
  for (const [key, val] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (typeof val === 'string') {
      out.push([fullKey, val]);
    } else if (val && typeof val === 'object' && !Array.isArray(val)) {
      collectLeafKeys(val, fullKey, out);
    }
  }
  return out;
}

function extractPlaceholders(str) {
  return [...str.matchAll(/\{\{(\w+)\}\}/g)].map((m) => m[1]).sort();
}

function collectFiles(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectFiles(full, out);
    } else if (entry.name.endsWith('.ts') || entry.name.endsWith('.tsx')) {
      if (entry.name === 'openapi.types.ts') continue;
      out.push(full);
    }
  }
  return out;
}

const failures = [];
const dictionaries = [
  ['en.json', enDict],
  ['am.json', amDict],
  ['om.json', omDict],
];

// 1. Verify all 22 ErrorCodes + UNKNOWN_ERROR + NETWORK_ERROR + TIMEOUT_ERROR exist in all dictionaries
const enumsSrc = fs.readFileSync(ENUMS_PATH, 'utf8');
const errorMatch = /export const ERROR_CODES = \[([\s\S]*?)\] as const;/.exec(enumsSrc);
if (errorMatch) {
  const codes = [...errorMatch[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
  for (const code of [...codes, 'UNKNOWN_ERROR', 'NETWORK_ERROR', 'TIMEOUT_ERROR']) {
    for (const [dictName, dict] of dictionaries) {
      if (!resolveKey(dict, `errors.${code}`)) {
        failures.push(`src/i18n/${dictName}: missing errors.${code}`);
      }
    }
  }
}

// 2. Verify am.json and om.json have every key from en.json with matching placeholders
const enLeaves = collectLeafKeys(enDict);
for (const [leafKey, enVal] of enLeaves) {
  const enParams = extractPlaceholders(enVal);
  for (const [dictName, dict] of [
    ['am.json', amDict],
    ['om.json', omDict],
  ]) {
    const translated = resolveKey(dict, leafKey);
    if (translated === null || translated.trim().length === 0) {
      failures.push(`src/i18n/${dictName}: missing or empty key "${leafKey}"`);
    } else {
      const targetParams = extractPlaceholders(translated);
      if (enParams.join(',') !== targetParams.join(',')) {
        failures.push(
          `src/i18n/${dictName}: placeholder mismatch on "${leafKey}" (expected [${enParams.join(', ')}], got [${targetParams.join(', ')}])`,
        );
      }
    }
  }
}

// 3. AST scan across src/**/*.ts(x) for hard-coded UI strings and invalid t() keys
for (const filePath of collectFiles(SRC_DIR)) {
  const rel = path.relative(ROOT, filePath);
  const content = fs.readFileSync(filePath, 'utf8');
  const scriptKind = filePath.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
  const sf = ts.createSourceFile(filePath, content, ts.ScriptTarget.Latest, true, scriptKind);

  function visit(node) {
    if (ts.isJsxText(node)) {
      const trimmed = node.getText(sf).trim();
      if (trimmed.length > 0) {
        const pos = sf.getLineAndCharacterOfPosition(node.getStart(sf));
        failures.push(`${rel}:${pos.line + 1}: Hard-coded JSX text "${trimmed}" (use t('...'))`);
      }
    }

    if (ts.isJsxAttribute(node) && node.initializer && ts.isStringLiteral(node.initializer)) {
      const attrName = node.name.getText(sf);
      if (UI_TEXT_PROPS.has(attrName) && node.initializer.text.trim().length > 0) {
        const pos = sf.getLineAndCharacterOfPosition(node.getStart(sf));
        failures.push(
          `${rel}:${pos.line + 1}: Hard-coded UI prop ${attrName}="${node.initializer.text}" (use t('...'))`,
        );
      }
    }

    if (
      ts.isCallExpression(node) &&
      ts.isIdentifier(node.expression) &&
      node.expression.text === 't' &&
      node.arguments.length >= 1 &&
      ts.isStringLiteral(node.arguments[0])
    ) {
      const key = node.arguments[0].text;
      if (!resolveKey(enDict, key)) {
        const pos = sf.getLineAndCharacterOfPosition(node.getStart(sf));
        failures.push(`${rel}:${pos.line + 1}: Missing i18n key "${key}" in src/i18n/en.json`);
      }
    }

    ts.forEachChild(node, visit);
  }

  visit(sf);
}

if (failures.length > 0) {
  console.error('i18n check failed:\n' + failures.map((f) => `  - ${f}`).join('\n'));
  process.exit(1);
}

console.log(
  `i18n check passed: 0 hard-coded UI strings, all ${enLeaves.length} keys and error codes present across en.json, am.json, and om.json.`,
);
