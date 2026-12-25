import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import ts from 'typescript';

const check = process.argv.includes('--check');
const config = resolve('tsconfig.json');
const output = resolve('src/ACKtopus.js');
const loader = resolve('dist/ACKtopus.local.user.js');

// Only replace a working local installation after a clean compile.
function writeIfChanged(file: string, text: string) {
    if (existsSync(file) && readFileSync(file, 'utf8') === text) return;
    if (check) throw new Error('The checked-in userscript is stale. Run npm run build.');
    const temp = file + '.' + process.pid + '.tmp';
    writeFileSync(temp, text);
    renameSync(temp, file);
    console.log('Updated', file);
}

function emit(file: string, text: string) {
    if (resolve(file) !== output) throw new Error('Unexpected output ' + file);
    // The IIFE has its own strict directive. Metadata must start on line one.
    text = text.replace(/^"use strict";\n/, '');
    const header = text.match(/^\/\/ ==UserScript==\n[\s\S]*?^\/\/ ==\/UserScript==/m)?.[0];
    if (!header || !text.startsWith(header)) throw new Error('Expected a Tampermonkey header at the beginning of the script.');
    const version = header.match(/^\/\/ @version\s+(\S+)$/m)?.[1];
    const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
    if (pkg.version !== version + '.0') throw new Error('package.json and @version disagree.');
    writeIfChanged(output, text);
    if (check) return;

    // Keep the same name, namespace and grants so the existing script can
    // use its saved settings. Never put a machine-specific path in Git.
    const dev = header
        .replace(/^(\/\/ @(?:updateURL|downloadURL)\s+)\S+$/gm, '$1none')
        .replace('// ==/UserScript==', `// @require      ${pathToFileURL(output).href}\n// ==/UserScript==\n`);
    mkdirSync('dist', { recursive: true });
    writeIfChanged(loader, dev);
}

const report = (diagnostic: ts.Diagnostic) => {
    console.error(ts.formatDiagnostic(diagnostic, {
        getCanonicalFileName: (file) => file,
        getCurrentDirectory: process.cwd,
        getNewLine: () => '\n',
    }).trimEnd());
};

if (process.argv.includes('--watch')) {
    const host = ts.createWatchCompilerHost(config, {}, { ...ts.sys, writeFile: emit }, ts.createSemanticDiagnosticsBuilderProgram, report);
    ts.createWatchProgram(host);
} else {
    const parsed = ts.getParsedCommandLineOfConfigFile(config, {}, { ...ts.sys, onUnRecoverableConfigFileDiagnostic: report });
    if (!parsed) process.exit(1);
    const program = ts.createProgram(parsed.fileNames, parsed.options);
    const result = program.emit(undefined, emit);
    for (const diagnostic of [...parsed.errors, ...result.diagnostics]) report(diagnostic);
    if (parsed.errors.length || result.emitSkipped) process.exitCode = 1;
}
