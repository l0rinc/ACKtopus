import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import ts from 'typescript';

const check = process.argv.includes('--check');
const config = resolve('tsconfig.json');
const output = resolve('src/ACKtopus.js');
const snapshot = resolve('dist/ACKtopus.user.js');
const loader = resolve('dist/ACKtopus.local.user.js');

// Tampermonkey reads the loader's metadata only when the user saves it.
// A version or description change alone does not affect how it runs.
function loaderSettings(text: string) {
    return text.replaceAll('\r\n', '\n').replace(/^\/\/ @(?:version|description)[ \t]+.*\n/gm, '').trim();
}

// Only replace a working local installation after a clean compile.
function writeIfChanged(file: string, text: string) {
    const previous = existsSync(file) ? readFileSync(file, 'utf8') : undefined;
    if (previous === text) return;
    if (check) throw new Error('The checked-in userscript is stale. Run npm run build.');
    const temp = file + '.' + process.pid + '.tmp';
    writeFileSync(temp, text);
    renameSync(temp, file);
    if (file === loader && previous !== undefined) {
        if (loaderSettings(previous) === loaderSettings(text)) return;
        console.warn('Development loader changed. Replace your existing ACKtopus entry in Tampermonkey with', loader);
    } else console.log('Updated', file);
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
    if (/^\/\/\s*@(require|resource)\s+.*\bfile:\/\//im.test(header)) {
        throw new Error('Only the development loader may reference local files.');
    }
    writeIfChanged(output, text);
    if (check) return;

    // Both local installs keep the existing script's identity and settings.
    // Only the small development loader needs access to the checkout.
    const pinned = header.replace(/^(\/\/ @(?:updateURL|downloadURL)\s+)\S+$/gm, '$1none');
    const dev = pinned.replace('// ==/UserScript==', () =>
        `// @require      ${pathToFileURL(output).href}\n// ==/UserScript==\n`);
    mkdirSync('dist', { recursive: true });
    writeIfChanged(snapshot, pinned + text.slice(header.length));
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
