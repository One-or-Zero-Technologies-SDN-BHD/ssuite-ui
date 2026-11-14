import test from 'node:test';
import assert from 'node:assert/strict';
import { createDropdown, initializeDropdowns, syncDropdowns, syncDropdownDisabled, destroyDropdowns, observeDropdowns } from '../../resources/js/dropdowns.mjs';

function select({deferred = false, length = false, disabled = false} = {}) {
    const classes = new Set(length ? ['dt-input'] : ['tom-select']);
    return {
        tagName: 'SELECT', isConnected: true, disabled, dataset: {}, length,
        options: [{value: '', textContent: 'All accounts', disabled: false}, {value: '1001', textContent: 'Bank', disabled: false}],
        value: '1001', name: 'account_id', required: true,
        classList: {add: (...values) => values.forEach(value => classes.add(value))},
        matches: selector => selector.includes('.dt-length') ? length : classes.has('tom-select') && !deferred,
        querySelectorAll: () => [],
    };
}
const root = selects => ({querySelectorAll: selector => selects.filter(select => select.matches(selector))});
function factory(calls) {
    return select => {
        calls.push(select);
        select.tomselect = {
            options: Object.fromEntries(select.options.map(option => [option.value, {text: option.textContent}])),
            isDisabled: select.disabled, events: [],
            disable() { this.isDisabled = true; select.disabled = true; this.events.push('disable'); },
            enable() { this.isDisabled = false; select.disabled = false; this.events.push('enable'); },
            sync() { this.value = select.value; this.events.push('sync'); },
            removeOption(value, silent) { assert.equal(silent, true); delete this.options[value]; },
            updateOption(value, option) { this.options[value] = option; },
            destroy() { this.events.push('destroy'); select.tomselect = undefined; },
        };
    };
}

test('shared initialization is idempotent and leaves custom dependent pickers alone', () => {
    const ordinary = select(), custom = select({deferred: true}), calls = [];
    initializeDropdowns(root([ordinary, custom]), factory(calls));
    initializeDropdowns(root([ordinary, custom]), factory(calls));
    assert.deepEqual(calls, [ordinary]);
    assert.equal(custom.tomselect, undefined);
    assert.equal(ordinary.value, '1001');
    assert.equal(ordinary.required, true);
    assert.equal(ordinary.name, 'account_id');
});

test('the native control remains usable when the dropdown dependency is unavailable', () => {
    const native = select();
    initializeDropdowns(root([native]), undefined);
    assert.equal(native.tomselect, undefined);
    assert.equal(native.value, '1001');
});

test('generated table page-size choices use the same style without sorting or search', () => {
    const length = select({length: true}), calls = [];
    initializeDropdowns(root([length]), factory(calls));
    assert.deepEqual(calls, [length]);
    assert.equal(length.dataset.nosort, '');
    assert.equal(length.dataset.nosearch, '');
});

test('programmatic report changes silently refresh selected values, labels and removed options', () => {
    const field = select(), calls = [];
    initializeDropdowns(root([field]), factory(calls));
    field.tomselect.options.stale = {text: 'Removed dataset field'};
    field.options[1].textContent = 'Cash';
    field.value = '';
    syncDropdowns(root([field]), factory(calls));
    assert.equal(field.tomselect.value, '');
    assert.equal(field.tomselect.options['1001'].text, 'Cash');
    assert.equal(field.tomselect.options.stale, undefined);
    assert.deepEqual(field.tomselect.events, ['sync']);
    assert.equal(calls.length, 1);
});

test('reactive disabled states are reflected without repeatedly toggling the control', () => {
    const field = select(), calls = [];
    initializeDropdowns(field, factory(calls));
    field.disabled = true;
    syncDropdownDisabled(field);
    syncDropdownDisabled(field);
    field.disabled = false;
    syncDropdownDisabled(field);
    assert.deepEqual(field.tomselect.events, ['disable', 'enable']);
});

test('replacement report fields destroy portal controls before rebuilding the form', () => {
    const field = select(), custom = select({deferred: true}), calls = [];
    initializeDropdowns(field, factory(calls));
    const control = field.tomselect;
    destroyDropdowns(root([field, custom]));
    assert.equal(field.tomselect, undefined);
    assert.deepEqual(control.events, ['destroy']);
    initializeDropdowns(field, factory(calls));
    assert.equal(calls.length, 2);
});

test('dynamic rows, removed rows and disabled attributes are handled without destroying moved controls', () => {
    let callback, observation;
    class Observer { constructor(fn) { callback = fn; } observe(root, options) { observation = options; } }
    const field = select(), moved = select(), calls = [];
    const create = factory(calls);
    initializeDropdowns(moved, create);
    observeDropdowns({}, Observer, create);
    callback([{type: 'childList', removedNodes: [moved], addedNodes: [field]}]);
    assert.ok(moved.tomselect);
    assert.ok(field.tomselect);
    field.disabled = true;
    callback([{type: 'attributes', target: field}]);
    assert.equal(field.tomselect.isDisabled, true);
    field.isConnected = false;
    callback([{type: 'childList', removedNodes: [field], addedNodes: []}]);
    assert.equal(field.tomselect, undefined);
    assert.deepEqual(observation.attributeFilter, ['disabled']);
});

test('teardown preserves values, disabled/required state and dynamic option markup for drafts', () => {
    const field = select(), calls = [];
    field.innerHTML = '<option value="saved">Current label</option>';
    field.value = 'saved'; field.disabled = true;
    initializeDropdowns(field, factory(calls));
    field.tomselect.destroy = () => { field.innerHTML = 'original markup'; field.value = ''; field.disabled = false; field.required = false; field.tomselect = undefined; };
    destroyDropdowns(field);
    assert.equal(field.value, 'saved'); assert.equal(field.innerHTML, '<option value="saved">Current label</option>');
    assert.equal(field.disabled, true); assert.equal(field.required, true);
});


test('sync keeps a selected empty All option visible without firing a change', () => {
    const field = select(), calls = [];
    field.options[0].selected = true;
    field.value = '';
    initializeDropdowns(field, factory(calls));
    field.tomselect.setValue = (values, silent) => {
        assert.deepEqual(values, ['']);
        assert.equal(silent, true);
        field.tomselect.restoredEmpty = true;
    };
    syncDropdowns(field, factory(calls));
    assert.equal(field.tomselect.restoredEmpty, true);
});


test('dynamic field helper preserves supplied attributes and leaves enhancement to the insertion lifecycle', () => {
    const native = {className: '', attributes: {}, setAttribute(name, value) { this.attributes[name] = value; }};
    const field = createDropdown({name: 'category_id', class: 'compact', required: true, disabled: false, 'data-nosort': ''}, {
        createElement(tag) { assert.equal(tag, 'select'); return native; },
    });
    assert.equal(field, native);
    assert.equal(field.className, 'tom-select w-full compact');
    assert.deepEqual(field.attributes, {name: 'category_id', required: '', 'data-nosort': ''});
    assert.equal(field.tomselect, undefined);
});
