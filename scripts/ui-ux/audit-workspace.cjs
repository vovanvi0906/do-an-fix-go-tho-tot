const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const parser = require('../../customer-app/node_modules/@babel/parser');
const traverse = require('../../customer-app/node_modules/@babel/traverse').default;
const root = path.resolve(__dirname, '../..');
const output = path.join(root, 'docs/ui-ux-standardization/evidence');
const baseline = JSON.parse(fs.readFileSync(path.join(output, 'workspace-baseline-20261210.json')));
const codeExtensions = ['.js', '.jsx', '.ts', '.tsx'];
function walk(dir) {
  return fs.existsSync(dir) ? fs.readdirSync(dir, { withFileTypes: true }).flatMap(e =>
    e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]) : [];
}
function resolveImport(file, name) {
  const base = path.resolve(path.dirname(file), name);
  return ['', ...codeExtensions, ...codeExtensions.map(ext => '/index' + ext)]
    .map(ext => base + ext).find(candidate => fs.existsSync(candidate) && fs.statSync(candidate).isFile());
}
const all = [], routes = [], imports = new Map(), parseErrors = [];
for (const platform of ['customer-app', 'worker-app', 'client']) {
  const files = ['src', 'app'].flatMap(dir => walk(path.join(root, platform, dir)))
    .filter(file => codeExtensions.includes(path.extname(file)) && !/\.test\.|\/__tests__\//.test(file));
  for (const file of files) {
    const name = path.relative(root, file), source = fs.readFileSync(file, 'utf8');
    const entry = { platform, file: name, lines: source.split('\n').length,
      rawColors: (source.match(/#[0-9a-fA-F]{3,8}\b/g) || []).length,
      rawDesignNumbers: (source.match(/\b(fontSize|borderRadius|padding\w*|margin\w*|gap):\s*\d+/g) || []).length,
      usesTokens: /theme\/tokens|(?:bg|text|border)-(?:brand|surface|canvas|text|border)\b/.test(source),
      protectedAtStart: Object.hasOwn(baseline, name), imports: [],
    };
    try {
      const ast = parser.parse(source, { sourceType: 'module', plugins: ['jsx', ['typescript', { dts: file.endsWith('.d.ts') }]] });
      const bindings = new Map();
      traverse(ast, {
        'ImportDeclaration|ExportNamedDeclaration|ExportAllDeclaration'(p) {
          const name = p.node.source?.value;
          if (!name?.startsWith('.')) return;
          const resolved = resolveImport(file, name);
          entry.imports.push({ source: name, resolved: resolved ? path.relative(root, resolved) : null });
          if (resolved && p.node.type === 'ImportDeclaration') for (const spec of p.node.specifiers) bindings.set(spec.local.name, path.relative(root, resolved));
        },
        JSXOpeningElement(p) {
          if (platform !== 'client' || !name.endsWith('/routers/routes.jsx') || p.node.name.name !== 'Route') return;
          const attrs = p.node.attributes;
          const routePath = attrs.find(a => a.name?.name === 'path')?.value?.value;
          const index = attrs.some(a => a.name?.name === 'index');
          if (routePath == null && !index) return;
          const ancestors = [];
          for (let parent = p.parentPath?.parentPath; parent; parent = parent.parentPath) {
            if (parent.node.type !== 'JSXElement' || parent.node.openingElement.name.name !== 'Route') continue;
            const parentPath = parent.node.openingElement.attributes.find(a => a.name?.name === 'path')?.value?.value;
            if (parentPath) ancestors.unshift(parentPath);
          }
          const fullPath = routePath?.startsWith('/') ? routePath : [...ancestors, routePath || ''].join('/').replace(/\/+/g, '/');
          const names = [];
          function collect(node) {
            if (!node || typeof node !== 'object') return;
            if (node.type === 'JSXOpeningElement' && node.name.type === 'JSXIdentifier') names.push(node.name.name);
            Object.values(node).forEach(value => { if (Array.isArray(value)) value.forEach(collect); else if (typeof value === 'object') collect(value); });
          }
          collect(attrs.find(a => a.name?.name === 'element')?.value);
          const screenFiles = names.filter(v => !['ProtectedRoute', 'Suspense'].includes(v)).map(v => bindings.get(v)).filter(Boolean);
          if (names.includes('TestAiPage')) screenFiles.push('client/src/pages/test-ai/TestAiPage.jsx');
          if (names.includes('HomeOrDashboardRedirect')) screenFiles.push('client/src/pages/HomePage.jsx');
          routes.push({ platform, route: fullPath, file: name, screenFiles, components: names, index, kind: 'Web route declaration',
            status: screenFiles.some(f => Object.hasOwn(baseline, f)) ? 'BLOCKED' : 'NOT_VERIFIED' });
        },
      });
    } catch (error) { parseErrors.push({ file: name, message: error.message }); }
    imports.set(name, entry.imports.map(v => v.resolved).filter(Boolean)); all.push(entry);
    if (platform !== 'client' && name.startsWith(platform + '/app/') && /\.(jsx|tsx|js)$/.test(name) && !/(_layout|\.styles)\./.test(name))
      routes.push({ platform, route: '/' + name.slice((platform + '/app/').length).replace(/\.(jsx|tsx|js)$/, ''), file: name,
        kind: 'Expo route entry', status: entry.protectedAtStart ? 'BLOCKED' : 'NOT_VERIFIED' });
  }
}
const changed = execFileSync('git', ['diff', '--name-only'], { cwd: root, encoding: 'utf8' }).trim().split('\n')
  .filter(file => !Object.hasOwn(baseline, file));
for (const route of routes) {
  const seen = new Set();
  function visit(file) { if (seen.has(file)) return; seen.add(file); (imports.get(file) || []).forEach(visit); }
  (route.platform === 'client' ? route.screenFiles : [route.file]).forEach(visit);
  route.changedDependencies = changed.filter(file => seen.has(file));
  route.staticCoverage = route.changedDependencies.length ? 'IN_PROGRESS' : 'TODO';
}
const summary = { generatedAt: new Date().toISOString(), branch: execFileSync('git', ['branch', '--show-current'], { cwd: root, encoding: 'utf8' }).trim(),
  sources: all.length, routeEntries: routes.length,
  counts: Object.fromEntries(['customer-app', 'worker-app', 'client'].map(app => [app, {
    sourceModules: all.filter(v => v.platform === app).length,
    routeEntries: routes.filter(v => v.platform === app).length,
    routesWithChangedDependencies: routes.filter(v => v.platform === app && v.changedDependencies.length).length,
  }])), parseErrors, unresolvedRelativeImports: all.flatMap(v => v.imports.filter(i => !i.resolved).map(i => ({ file: v.file, source: i.source }))),
  limitations: ['Static import closure overapproximates runtime consumers; index re-exports can include unused modules.', 'Web route declarations include redirects, DEV-only and non-admin routes; screenFiles identifies their actual entry modules.', 'Route entries are not distinct verified screens.'],
};
fs.writeFileSync(path.join(output, 'source-audit-20261210.json'), JSON.stringify({ summary, routes, sources: all }, null, 2));
console.log(JSON.stringify(summary, null, 2));
