// Simulates the Expo Router require context for the mobile app so that the
// generated route tree can be inspected without running Metro.
const path = require('node:path');
const fs = require('node:fs');

const appDir = path.resolve(__dirname, '../src/app');

function walk(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...walk(full));
    } else if (/\.tsx?$/.test(entry.name)) {
      files.push(full);
    }
  }
  return files;
}

const keys = walk(appDir).map((file) => './' + path.relative(appDir, file));

const contextModule = (id) => {
  const file = path.join(appDir, id.replace(/^\.\//, ''));
  if (!fs.existsSync(file)) {
    throw new Error('Unknown route: ' + id);
  }
  const source = fs.readFileSync(file, 'utf8');
  return { default: () => null, __source: source };
};
contextModule.keys = () => keys;

const { getRoutes } = require('expo-router/build/getRoutes.js');

const node = getRoutes(contextModule, { platform: 'ios' });

function print(n, depth = 0) {
  const indent = '  '.repeat(depth);
  console.log(`${indent}${n.type} "${n.route}"`);
  for (const child of n.children ?? []) {
    print(child, depth + 1);
  }
}

print(node);
