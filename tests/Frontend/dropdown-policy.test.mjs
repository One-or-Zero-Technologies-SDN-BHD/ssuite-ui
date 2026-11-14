import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync, symlinkSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { dropdownInventory, checkDropdowns, writeBaseline } from '../../scripts/check-dropdowns.mjs';

function fixture(fn) {
    const root = mkdtempSync(join(tmpdir(), 'ssuite-dropdown-policy-'));
    const write = (file, content) => { const path=join(root,file); mkdirSync(dirname(path),{recursive:true});writeFileSync(path,content); };
    write('resources/js/dropdowns.js', "export * from '../../vendor/neophyteheaven/ssuite-ui/resources/js/dropdowns.mjs';\n");
    for (const name of ['dropdown-assets','dropdown-init','tomselect']) write(`resources/views/partials/${name}.blade.php`, `@include('ssuite::partials.${name}')\n`);
    try { fn(root, write); } finally { rmSync(root,{recursive:true,force:true}); }
}

test('new packaged dropdowns pass without expanding compatibility exceptions', () => fixture((root,write) => {
    const baseline={version:1,controls:dropdownInventory(root)};
    write('resources/views/new.blade.php','<x-ssuite::select name="category_id"><option>Category</option></x-ssuite::select>');
    write('resources/js/new.mjs', "import {createDropdown} from './dropdowns.js'; const field = createDropdown({name: 'category_id'});");
    assert.deepEqual(checkDropdowns(root,baseline),[]);
}));

test('reviewed legacy controls pass, but copying one into a new file or adding another fails', () => fixture((root,write) => {
    const markup='<select class="tom-select"><option>Old control</option></select>';
    write('resources/views/legacy.blade.php',markup);
    const baseline={version:1,controls:dropdownInventory(root)};
    assert.deepEqual(checkDropdowns(root,baseline),[]);
    write('resources/views/legacy.blade.php',markup+markup);
    assert.ok(checkDropdowns(root,baseline).some(error=>error.includes('legacy.blade.php')));
    write('resources/views/new.blade.php',markup);
    assert.ok(checkDropdowns(root,baseline).some(error=>error.includes('new.blade.php')));
}));

test('removing legacy fields and comments does not require enlarging the baseline', () => fixture((root,write) => {
    write('resources/views/legacy.blade.php','<select name="old"></select>');
    const baseline={version:1,controls:dropdownInventory(root)};
    write('resources/views/legacy.blade.php','{{-- <select name="example"></select> --}}<x-select name="new" />');
    assert.deepEqual(checkDropdowns(root,baseline),[]);
}));

test('new direct constructors and dynamic native fields require the package helpers', () => fixture((root,write) => {
    const baseline={version:1,controls:dropdownInventory(root)};
    write('resources/js/new.js',"const select = document.createElement('select'); new TomSelect(select);");
    assert.equal(checkDropdowns(root,baseline).filter(error=>error.includes('new.js')).length,2);
}));

test('local component and implementation overrides cannot silently shadow the package', () => fixture((root,write) => {
    const baseline={version:1,controls:dropdownInventory(root)};
    write('resources/views/components/select.blade.php','<select></select>');
    write('resources/js/dropdowns.js','function localDropdownImplementation() {}');
    const errors=checkDropdowns(root,baseline);
    assert.ok(errors.some(error=>error.includes('shadows')));
    assert.ok(errors.some(error=>error.includes('delegate directly')));
}));

test('missing baselines fail closed and the explicit reviewed writer produces a valid inventory', () => fixture((root,write) => {
    assert.ok(checkDropdowns(root,null).length);
    write('resources/views/legacy.blade.php','<select name="a"></select>');
    const file=join(root,'tests/Fixtures/dropdown-legacy.json');
    writeBaseline(root,file);
    assert.deepEqual(checkDropdowns(root,JSON.parse(readFileSync(file,'utf8'))),[]);
}));


test('the CLI enforces the policy when invoked through a linked package', () => fixture((root,write) => {
    const file=join(root,'tests/Fixtures/dropdown-legacy.json');
    writeBaseline(root,file);
    write('resources/views/new.blade.php','<select name="unmanaged"></select>');
    const linked=join(root,'linked-check.mjs');
    symlinkSync(fileURLToPath(new URL('../../scripts/check-dropdowns.mjs',import.meta.url)),linked);
    const result=spawnSync(process.execPath,[linked,'--root='+root],{encoding:'utf8'});
    assert.equal(result.status,1);
    assert.ok(result.stderr.includes('new or changed unmanaged dropdown'));
}));
