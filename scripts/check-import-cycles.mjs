// Fails when modules under src/ import each other in a cycle.
//
// Replaces ESLint's import/no-cycle, which took most of the lint time. This walks the whole
// import graph once (no depth limit), resolving imports with the compiler options in
// tsconfig.json. Type-only imports and dynamic import() calls are not counted, because neither
// creates a runtime cycle.

import { readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import ts from "typescript";

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const SOURCE_DIR = path.join(ROOT, "src");
const SOURCE_FILE = /\.(ts|tsx)$/;

function readCompilerOptions() {
  const configPath = path.join(ROOT, "tsconfig.json");
  const { config, error } = ts.readConfigFile(configPath, ts.sys.readFile);

  if (error) {
    throw new Error(ts.flattenDiagnosticMessageText(error.messageText, "\n"));
  }

  return ts.parseJsonConfigFileContent(config, ts.sys, ROOT).options;
}

function listSourceFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = path.join(dir, entry.name);

    if (entry.isDirectory()) {
      return listSourceFiles(fullPath);
    }

    return SOURCE_FILE.test(entry.name) && !entry.name.endsWith(".d.ts") ? [fullPath] : [];
  });
}

function isTypeOnly(statement) {
  if (ts.isImportDeclaration(statement)) {
    const clause = statement.importClause;

    if (!clause) {
      return false;
    }

    if (clause.isTypeOnly) {
      return true;
    }

    const bindings = clause.namedBindings;

    return (
      !clause.name &&
      bindings !== undefined &&
      ts.isNamedImports(bindings) &&
      bindings.elements.length > 0 &&
      bindings.elements.every((element) => element.isTypeOnly)
    );
  }

  if (statement.isTypeOnly) {
    return true;
  }

  const clause = statement.exportClause;

  return (
    clause !== undefined &&
    ts.isNamedExports(clause) &&
    clause.elements.length > 0 &&
    clause.elements.every((element) => element.isTypeOnly)
  );
}

function runtimeSpecifiers(filePath) {
  const text = ts.sys.readFile(filePath) ?? "";
  const source = ts.createSourceFile(filePath, text, ts.ScriptTarget.Latest, false);

  return source.statements
    .filter((statement) => ts.isImportDeclaration(statement) || ts.isExportDeclaration(statement))
    .filter(
      (statement) => statement.moduleSpecifier && ts.isStringLiteral(statement.moduleSpecifier),
    )
    .filter((statement) => !isTypeOnly(statement))
    .map((statement) => statement.moduleSpecifier.text);
}

function buildGraph(files, options) {
  const known = new Set(files);
  const graph = new Map();

  for (const file of files) {
    const targets = new Set();

    for (const specifier of runtimeSpecifiers(file)) {
      const resolved = ts.resolveModuleName(specifier, file, options, ts.sys).resolvedModule;
      const target = resolved && path.resolve(resolved.resolvedFileName);

      if (target && known.has(target)) {
        targets.add(target);
      }
    }

    graph.set(file, [...targets]);
  }

  return graph;
}

// Tarjan's algorithm, iterative so deep graphs cannot overflow the stack.
function findCycles(graph) {
  const index = new Map();
  const lowLink = new Map();
  const onStack = new Set();
  const stack = [];
  const cycles = [];
  let next = 0;

  for (const start of graph.keys()) {
    if (index.has(start)) {
      continue;
    }

    const work = [{ node: start, edge: 0 }];
    index.set(start, next);
    lowLink.set(start, next);
    next += 1;
    stack.push(start);
    onStack.add(start);

    while (work.length > 0) {
      const frame = work[work.length - 1];
      const edges = graph.get(frame.node) ?? [];

      if (frame.edge < edges.length) {
        const target = edges[frame.edge];
        frame.edge += 1;

        if (!index.has(target)) {
          index.set(target, next);
          lowLink.set(target, next);
          next += 1;
          stack.push(target);
          onStack.add(target);
          work.push({ node: target, edge: 0 });
        } else if (onStack.has(target)) {
          lowLink.set(frame.node, Math.min(lowLink.get(frame.node), index.get(target)));
        }

        continue;
      }

      work.pop();

      if (work.length > 0) {
        const parent = work[work.length - 1].node;
        lowLink.set(parent, Math.min(lowLink.get(parent), lowLink.get(frame.node)));
      }

      if (lowLink.get(frame.node) !== index.get(frame.node)) {
        continue;
      }

      const component = [];
      let member;

      do {
        member = stack.pop();
        onStack.delete(member);
        component.push(member);
      } while (member !== frame.node);

      const selfImport = (graph.get(frame.node) ?? []).includes(frame.node);

      if (component.length > 1 || selfImport) {
        cycles.push(component.sort());
      }
    }
  }

  return cycles;
}

const files = listSourceFiles(SOURCE_DIR);
const cycles = findCycles(buildGraph(files, readCompilerOptions()));

if (cycles.length > 0) {
  for (const cycle of cycles) {
    console.error("Import cycle between:");

    for (const file of cycle) {
      console.error(`  ${path.relative(ROOT, file)}`);
    }
  }

  console.error(`\n${String(cycles.length)} import cycle(s) found under src/.`);
  process.exit(1);
}

process.stdout.write(`No import cycles in ${String(files.length)} files under src/.\n`);
