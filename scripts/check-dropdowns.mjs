#!/usr/bin/env node
import { existsSync, realpathSync, readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const compatibility = {
    'resources/js/dropdowns.js': "export * from '../../vendor/neophyteheaven/ssuite-ui/resources/js/dropdowns.mjs';",
    'resources/views/partials/dropdown-assets.blade.php': "@include('ssuite::partials.dropdown-assets')",
    'resources/views/partials/dropdown-init.blade.php': "@include('ssuite::partials.dropdown-init')",
    'resources/views/partials/tomselect.blade.php': "@include('ssuite::partials.tomselect')",
};
const hash = value => createHash('sha256').update(value.replace(/\s+/g, ' ').trim()).digest('hex');
const read = file => readFileSync(file, 'utf8');
function files(directory) {
    if (!existsSync(directory)) return [];
    return readdirSync(directory, {withFileTypes: true}).flatMap(entry => {
        const path = join(directory, entry.name);
        if (entry.isSymbolicLink()) return [];
        return entry.isDirectory() ? files(path) : [path];
    });
}
export function dropdownInventory(root) {
    const inventory = {};
    for (const file of files(join(root, 'resources')).sort()) {
        if (!/\.(blade\.php|[cm]?js|ts|vue)$/.test(file)) continue;
        const source = read(file).replace(/\{\{--[\s\S]*?--\}\}|<!--[\s\S]*?-->/g, '');
        const entries = {};
        // Blade component calls do not match this native <select> expression.
        for (const match of source.matchAll(/<select\b(?:"[^"]*"|'[^']*'|[^'">])*>/g)) {
            const key = 'native:'+hash(match[0]);
            entries[key] = (entries[key] || 0) + 1;
        }
        for (const pattern of [/\bnew\s+(?:window\.)?TomSelect\s*\(/g, /\b(?:document|ownerDocument)\.createElement\(\s*['"]select['"]\s*\)/g]) {
            const count = [...source.matchAll(pattern)].length;
            if (count) entries[pattern.source.includes('TomSelect') ? 'custom-constructor' : 'dynamic-native'] = count;
        }
        if (Object.keys(entries).length) inventory[relative(root, file).split('\\').join('/')] = entries;
    }
    return inventory;
}
export function checkDropdowns(root, baseline) {
    const errors = [];
    if (baseline?.version !== 1 || !baseline.controls || typeof baseline.controls !== 'object') {
        return ['Missing or invalid reviewed dropdown baseline.'];
    }
    const current = dropdownInventory(root);
    for (const [file, entries] of Object.entries(current)) {
        for (const [key, count] of Object.entries(entries)) {
            if (count > (baseline.controls[file]?.[key] || 0)) {
                errors.push(`${file}: new or changed unmanaged dropdown (${key.split(':')[0]}). Use <x-ssuite::select> or the package createDropdown()/initializer for dynamic fields.`);
            }
        }
    }
    for (const [file, expected] of Object.entries(compatibility)) {
        if (!existsSync(join(root, file)) || read(join(root, file)).trim() !== expected) {
            errors.push(`${file}: must delegate directly to ssuite-ui; shared dropdown implementations belong in the package.`);
        }
    }
    for (const file of [
        'resources/views/components/select.blade.php',
        'resources/views/vendor/ssuite/components/select.blade.php',
        'resources/views/vendor/ssuite/partials/dropdown-assets.blade.php',
        'resources/views/vendor/ssuite/partials/dropdown-init.blade.php',
        'resources/views/vendor/ssuite/partials/tomselect.blade.php',
    ]) if (existsSync(join(root, file))) errors.push(`${file}: shadows the shared dropdown standard. Remove the override or move the compatible change to ssuite-ui.`);
    return errors;
}
export function writeBaseline(root, file) {
    const baseline = {version: 1, reason: 'Reviewed pre-existing controls retained for compatibility. New controls use ssuite-ui components/helpers; baseline changes require explicit review.', controls: dropdownInventory(root)};
    mkdirSync(dirname(file), {recursive: true});
    writeFileSync(file, JSON.stringify(baseline, null, 2)+'\n');
}
if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
    const args = process.argv.slice(2);
    const rootArg = args.find(value => value.startsWith('--root='));
    const root = resolve(rootArg ? rootArg.slice(7) : process.cwd());
    const baselineFile = join(root, 'tests/Fixtures/dropdown-legacy.json');
    if (args.includes('--write-baseline')) {
        writeBaseline(root, baselineFile);
        console.log('Wrote reviewed compatibility inventory. Review its diff before committing.');
    } else {
        let baseline;
        try { baseline = JSON.parse(read(baselineFile)); } catch { /* Report an actionable validation failure below. */ }
        const errors = checkDropdowns(root, baseline);
        if (errors.length) {
            errors.forEach(error => console.error(error));
            process.exitCode = 1;
        } else console.log('Dropdown standard passed: packaged controls and reviewed legacy exceptions.');
    }
}
