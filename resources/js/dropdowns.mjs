// Shared searchable controls. Dependent pickers retain
// their own initializer through data-defer-tom.
const selector = 'select.tom-select:not([data-defer-tom]), select.js-select:not([data-defer-tom])';
const controls = root => [
    ...(root?.matches?.(selector) ? [root] : []),
    ...Array.from(root?.querySelectorAll?.(selector) ?? []),
];

// For JavaScript-built fields; enhancement happens after insertion, with the
// same lifecycle as server-rendered <x-ssuite::select> components.
export function createDropdown(attributes = {}, ownerDocument = globalThis.document) {
    const select = ownerDocument.createElement('select');
    select.className = 'tom-select w-full';
    for (const [name, value] of Object.entries(attributes)) {
        if (name === 'class') select.className += ' ' + value;
        else if (value === true) select.setAttribute(name, '');
        else if (value !== false && value != null) select.setAttribute(name, String(value));
    }
    return select;
}

export function syncDropdownDisabled(select) {
    const control = select?.tomselect;
    if (!control || Boolean(control.isDisabled) === Boolean(select.disabled)) return;
    select.disabled ? control.disable() : control.enable();
}

export function initializeDropdowns(root = document, initialize = globalThis.window?.initTomSelect) {
    if (typeof initialize !== 'function') return;
    const lengths = [
        ...(root?.matches?.('.dt-length select, .dataTables_length select') ? [root] : []),
        ...Array.from(root?.querySelectorAll?.('.dt-length select, .dataTables_length select') ?? []),
    ];
    lengths.forEach(select => {
        select.classList.add('tom-select');
        select.dataset.nosearch = '';
        select.dataset.nosort = '';
    });
    controls(root).forEach(select => {
        if (!select.tomselect) initialize(select);
        syncDropdownDisabled(select);
    });
    lengths.forEach(select => select.tomselect?.wrapper?.classList.remove('dt-input'));
}

export function syncDropdowns(root = document, initialize = globalThis.window?.initTomSelect) {
    initializeDropdowns(root, initialize);
    controls(root).forEach(select => {
        const control = select.tomselect;
        if (!control) return;
        const options = Array.from(select.options);
        const selected = options.filter(option => option.selected).map(option => option.value);
        const values = new Set(options.map(option => option.value));
        Object.keys(control.options).filter(value => !values.has(value)).forEach(value => control.removeOption(value, true));
        options.forEach(option => {
            const current = control.options[option.value];
            if (current && (current.text !== option.textContent || Boolean(current.disabled) !== option.disabled)) {
                control.updateOption(option.value, {...current, text: option.textContent, disabled: option.disabled});
            }
        });
        control.sync();
        // sync() drops the empty value even when it is a visible “All” option.
        if (selected.includes('')) control.setValue(selected, true);
        syncDropdownDisabled(select);
    });
}

export function destroyDropdowns(root) {
    controls(root).forEach(select => {
        if (!select.tomselect) return;
        const markup = select.innerHTML;
        const value = select.value;
        const selected = Array.from(select.options ?? []).filter(option => option.selected).map(option => option.value);
        const disabled = select.disabled, required = select.required;
        select.tomselect.destroy();
        if (typeof markup === 'string') select.innerHTML = markup;
        if (select.multiple) Array.from(select.options).forEach(option => { option.selected = selected.includes(option.value); });
        else select.value = value;
        select.disabled = disabled;
        select.required = required;
    });
}

export function observeDropdowns(root, Observer = globalThis.MutationObserver, initialize = globalThis.window?.initTomSelect) {
    if (!Observer || typeof initialize !== 'function') return;
    const observer = new Observer(records => {
        for (const record of records) {
            if (record.type === 'attributes') {
                if (record.target.tagName === 'SELECT') syncDropdownDisabled(record.target);
                continue;
            }
            record.removedNodes.forEach(node => { if (!node.isConnected) destroyDropdowns(node); });
            record.addedNodes.forEach(node => { if (node.isConnected) initializeDropdowns(node, initialize); });
        }
    });
    observer.observe(root, {childList: true, subtree: true, attributes: true, attributeFilter: ['disabled']});
    return observer;
}

if (typeof document !== 'undefined') {
    let observer;
    const boot = () => {
        initializeDropdowns();
        observer?.disconnect();
        observer = observeDropdowns(document.documentElement);
    };
    window.initializeDropdowns = initializeDropdowns;
    window.SsuiteDropdowns = {initialize: initializeDropdowns, sync: syncDropdowns, create: createDropdown};
    if (document.readyState !== 'complete') document.addEventListener('DOMContentLoaded', boot);
    else boot();
    document.addEventListener('livewire:navigating', () => { observer?.disconnect(); destroyDropdowns(document); });
    document.addEventListener('livewire:navigated', boot);
    document.addEventListener('reset', event => setTimeout(() => syncDropdowns(event.target), 0));
}
