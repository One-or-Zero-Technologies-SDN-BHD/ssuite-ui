import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = readFileSync(new URL('../../resources/views/partials/dropdown-assets.blade.php', import.meta.url), 'utf8');
const script = source.match(/<script nonce="[^\n]*">\s*(window\.initTomSelect[\s\S]*?)<\/script>/)[1];
function setup({multiple = false, legacy = false, attrs = {}, defaults = [false, false], selected = 0} = {}) {
    const el = {
        multiple, selectedIndex: selected, options: defaults.map(defaultSelected => ({defaultSelected})),
        classList: {contains: name => legacy && name === 'js-select'},
        hasAttribute: name => Object.hasOwn(attrs, name), getAttribute: name => attrs[name] ?? null,
        querySelector: () => null,
    };
    const window = {TomSelect: function (element, settings) {
        this.settings = {...settings, labelField: 'text'};
        this.options = {a: {text: 'Current selection'}};
        this.control_input = {};
        this.getValue = () => 'a';
        this.on = (event, handler) => { this.handler = handler; };
        element.tomselect = this;
    }};
    vm.runInNewContext(script, {window});
    return {el, window, create: () => window.initTomSelect(el)};
}

test('implicit first-option defaults survive enhancement without changing the current value', () => {
    const {el, create} = setup({selected: 1});
    create();
    assert.equal(el.options[0].defaultSelected, true);
    assert.equal(el.options[1].defaultSelected, false);
    assert.equal(el.selectedIndex, 1);
});

test('explicit and multiple-selection defaults are left intact', () => {
    for (const config of [{defaults: [false, true]}, {multiple: true}]) {
        const {el, create} = setup(config);
        const before = el.options.map(option => option.defaultSelected);
        create();
        assert.deepEqual(el.options.map(option => option.defaultSelected), before);
    }
});

test('legacy ordering and both fixed-choice flag conventions are supported', () => {
    const legacy = setup({legacy: true}).create();
    assert.equal(legacy.settings.sortField.length, 0);
    for (const attrs of [{'data-nosort': '', 'data-nosearch': ''}, {'data-tom-no-sort': '', 'data-tom-no-search': ''}]) {
        const control = setup({attrs}).create();
        assert.equal(control.settings.sortField.length, 0);
        assert.equal(control.settings.controlInput, null);
    }
});

test('custom creation, placeholders and retained selected labels remain available to CRM builders', () => {
    const control = setup({attrs: {'data-tom-create': '', 'data-placeholder': 'Choose a field', 'data-tom-keep-value': ''}}).create();
    assert.equal(control.settings.create, true);
    assert.equal(control.settings.createOnBlur, true);
    assert.equal(control.settings.allowEmptyOption, true);
    assert.equal(control.control_input.placeholder, 'Current selection');
    control.getValue = () => '';
    control.handler();
    assert.equal(control.control_input.placeholder, 'Choose a field');
});

test('duplicate initialization and a missing dependency preserve the native control', () => {
    const {el, window, create} = setup();
    assert.equal(create(), create());
    delete el.tomselect;
    delete window.TomSelect;
    assert.equal(create(), undefined);
    assert.equal(el.tomselect, undefined);
});

test('implicit defaults skip disabled options and disabled option groups', () => {
    const {el, create} = setup();
    el.options = [
        {defaultSelected: false, disabled: true},
        {defaultSelected: false, parentElement: {tagName: 'OPTGROUP', disabled: true}},
        {defaultSelected: false},
    ];
    el.selectedIndex = 2;
    create();
    assert.deepEqual(el.options.map(option => option.defaultSelected), [false, false, true]);
    assert.equal(el.selectedIndex, 2);
});
