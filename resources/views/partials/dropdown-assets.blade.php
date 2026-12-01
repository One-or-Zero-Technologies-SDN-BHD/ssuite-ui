{{-- One shared searchable-select dependency and theme for app and legacy pages. --}}
@once
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/tom-select@2.3.1/dist/css/tom-select.min.css" integrity="sha384-krui876Mk6M6Lq6uj1SQo+u4MoImxFwCfwzWNU982QBMNci3VMZ3FoYSdUakJD5I" crossorigin="anonymous">
    <style>
        /* TomSelect: match textbox height & styling exactly */
        .ts-wrapper .ts-control {
            padding: 0.625rem 1rem !important;
            border-radius: 0.5rem !important;
            border-color: #d1d5db !important;
            background-color: #ffffff !important;
            font-size: 0.875rem !important;
            line-height: 1.25rem !important;
            transition: all 0.2s;
            box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05) !important;
            min-height: 44px !important;
            display: flex !important;
            align-items: center !important;
        }

        .ts-wrapper.focus .ts-control {
            background-color: #ffffff !important;
            border-color: var(--color-brand-500, #6366f1) !important;
            box-shadow: 0 0 0 1px var(--color-brand-500, #6366f1) !important;
        }

        .ts-control>input {
            font-size: 0.875rem !important;
            line-height: 1.25rem !important;
        }

        .ts-control .item {
            font-size: 0.875rem !important;
        }

        .ts-dropdown {
            border-radius: 0.5rem !important;
            border-color: #d1d5db !important;
            margin-top: 4px !important;
            box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05) !important;
            z-index: 99999 !important;
        }

        .ts-dropdown .option {
            padding: 0.5rem 1rem !important;
            font-size: 0.875rem !important;
        }

        .ts-dropdown .option.active {
            background-color: var(--color-brand-50, #eef2ff) !important;
            color: var(--color-brand-700, #4338ca) !important;
        }

        /* Single-select: keep the control on one line when focused/typing.
           The base tom-select uses flex-wrap:wrap, so a long selected item plus
           the search input spilled onto a second row (min-height doubled). */
        .ts-wrapper.single .ts-control {
            flex-wrap: nowrap !important;
        }
        .ts-wrapper.single .ts-control > .item {
            min-width: 0;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
        }
        .ts-wrapper.single .ts-control > input {
            flex: 1 1 auto;
            min-width: 0 !important;
        }

        /* Dark Mode Support for Tom Select */
        html.dark .ts-control {
            background-color: var(--color-gray-800, #1c1c1c) !important;
            /* bg-gray-800 */
            border-color: var(--color-gray-700, #343434) !important;
            /* border-gray-700 */
            color: var(--color-gray-100, #f5f5f5) !important;
            /* text-gray-100 */
        }

        html.dark .ts-control>input {
            color: var(--color-gray-100, #f5f5f5) !important;
            /* text-gray-100 */
        }

        html.dark .ts-wrapper.focus .ts-control {
            background-color: var(--color-gray-800, #1c1c1c) !important;
            border-color: var(--color-brand-400, #818cf8) !important;
            box-shadow: 0 0 0 1px var(--color-brand-400, #818cf8) !important;
        }

        html.dark .ts-dropdown {
            background-color: var(--color-gray-800, #1c1c1c) !important;
            /* bg-gray-800 */
            border-color: var(--color-gray-700, #343434) !important;
            /* border-gray-700 */
            color: var(--color-gray-100, #f5f5f5) !important;
            /* text-gray-100 */
        }

        html.dark .ts-dropdown .option {
            color: var(--color-gray-100, #f5f5f5) !important;
        }

        html.dark .ts-dropdown .option.active {
            background-color: var(--color-gray-700, #343434) !important;
            /* bg-gray-700 */
            color: var(--color-brand-300, #a5b4fc) !important;
        }
        .ts-wrapper.single .ts-control { padding-right: 2.5rem !important; position: relative; }
        .ts-wrapper.single.input-active:not(.ssuite-inline-search) .ts-control:has(> input) > .item { display: none; }
        /* Keep the selected item in the layout so compact fields and their
           dropdown menus keep their width when focus or a search begins. */
        .ts-wrapper.ssuite-inline-search:not(.input-hidden) .ts-control:has(> .item) > input {
            position: absolute;
            inset-inline: 1rem 2.5rem;
            width: calc(100% - 3.5rem);
            margin: 0 !important;
        }
        .ts-wrapper.ssuite-inline-search:not(.ssuite-searching) .ts-control:has(> .item) > input {
            caret-color: transparent;
        }
        .ts-wrapper.ssuite-inline-search:not(.ssuite-searching) .ts-control:has(> .item) > input::placeholder {
            color: transparent;
        }
        .ts-wrapper.ssuite-inline-search.ssuite-searching .ts-control > .item {
            visibility: hidden;
        }
        .ts-wrapper.single .ts-control::after { content: ''; pointer-events: none; position: absolute; right: 1rem; top: 50%; width: .45rem; height: .45rem; border: solid var(--color-gray-500, #6b7280); border-width: 0 1.5px 1.5px 0; transform: translateY(-70%) rotate(45deg); }
        .ts-wrapper.single.dropdown-active .ts-control::after { transform: translateY(-20%) rotate(225deg); }
        html.dark .ts-wrapper.single .ts-control::after { border-color: var(--color-gray-400, #9ca3af); }
        .ts-wrapper.multi .ts-control { padding-block: .5rem !important; }
        /* Preserve layout sizing while keeping native field padding off wrappers. */
        .ts-wrapper { min-width: 0; padding: 0 !important; border: 0 !important; box-shadow: none !important; background: transparent !important; }
        .ts-control { color: var(--color-gray-900, #111827); }
        .ts-wrapper.disabled { opacity: .6; }
        .ts-wrapper.disabled .ts-control { cursor: not-allowed; }
        .ts-wrapper.multi .ts-control > .item { border-radius: .375rem; background: var(--color-brand-50, #eef2ff); color: var(--color-brand-700, #4338ca); }
        html.dark .ts-wrapper.multi .ts-control > .item { background: color-mix(in srgb, var(--color-brand-500, #6366f1) 20%, transparent); color: var(--color-brand-200, #c7d2fe); }
        .dt-filter > .ts-wrapper { min-width: 9rem; }
        .dt-filter .ts-control, .dataTables_length .ts-control, .dt-length .ts-control { min-height: 38px !important; padding: .375rem .75rem !important; }
        .dt-filter .ts-control > input { height: auto; min-width: 0; padding: 0; border: 0; box-shadow: none; background: transparent; }
        /* Compact table filters share a row without inheriting full-width field wrappers. */
        .ssuite-filter-row { display: flex; flex-wrap: wrap; align-items: center; gap: .5rem; min-width: 0; }
        .ssuite-filter-row > .ts-wrapper, .ssuite-filter-row > select { width: auto; flex: 0 1 auto; min-width: 10rem; max-width: 100%; }
        .ssuite-filter-row .ts-control { min-height: 38px !important; padding-block: .375rem !important; }
        .ssuite-filter-row > button { flex-shrink: 0; white-space: nowrap; }
        @media (max-width: 639px) {
            .ssuite-filter-row { width: 100%; }
            .ssuite-filter-row > .ts-wrapper, .ssuite-filter-row > select { flex: 1 1 100%; width: 100%; }
        }
    </style>
    <script nonce="{{ $cspNonce ?? '' }}" src="https://cdn.jsdelivr.net/npm/tom-select@2.3.1/dist/js/tom-select.complete.min.js" integrity="sha384-cnROoUgVILyibe3J0zhzWoJ9p2WmdnK7j/BOTSWqVDbC1pVw2d+i6Q/1ESKJKCYf" crossorigin="anonymous"></script>
    <script nonce="{{ $cspNonce ?? '' }}">
        window.initTomSelect = function (el) {
            if (!el || el.tomselect || typeof window.TomSelect !== 'function') return el?.tomselect;
            // TomSelect may reorder native options. Preserve the browser's implicit
            // first-option default so resetting a form restores the same value.
            if (!el.multiple && el.options.length && !Array.from(el.options).some(option => option.defaultSelected)) {
                const selectedIndex = el.selectedIndex;
                const firstEnabled = Array.from(el.options).find(option => !option.disabled
                    && !(option.parentElement?.tagName === 'OPTGROUP' && option.parentElement.disabled));
                if (firstEnabled) firstEnabled.defaultSelected = true;
                el.selectedIndex = selectedIndex;
            }
            const legacy = el.classList.contains('js-select');
            const preserveOrder = legacy || el.hasAttribute('data-nosort')
                || el.hasAttribute('data-tom-no-sort') || el.hasAttribute('data-no-sort');
            const options = {
                create: false,
                maxOptions: legacy ? null : 1000,
                plugins: el.multiple ? ['remove_button'] : [],
                dropdownParent: 'body',
                sortField: preserveOrder ? [] : { field: 'text', direction: 'asc' },
                onItemAdd() { this.setTextboxValue(''); this.refreshOptions(false); },
            };
            if (legacy) {
                options.persist = false;
                options.hideSelected = false;
            }
            const placeholder = el.getAttribute('data-placeholder') || el.getAttribute('placeholder');
            if (placeholder) options.placeholder = placeholder;
            if (el.hasAttribute('data-placeholder')) options.allowEmptyOption = true;
            if (el.hasAttribute('data-tom-create')) {
                options.create = true;
                options.createOnBlur = true;
            }
            const keepValue = el.hasAttribute('data-tom-keep-value');
            if (keepValue) options.hideSelected = true;
            if (el.hasAttribute('data-nosearch') || el.hasAttribute('data-tom-no-search') || el.hasAttribute('data-no-search')) {
                options.controlInput = null;
            }
            if (el.hasAttribute('data-allow-empty')) options.allowEmptyOption = true;
            if (el.querySelector('optgroup')) options.lockOptgroupOrder = true;
            const control = new window.TomSelect(el, options);
            if (control.settings.mode === 'single' && control.control_input.parentElement === control.control) {
                const input = control.control_input;
                const syncSearch = () => control.wrapper.classList.toggle('ssuite-searching', input.value.length > 0);
                control.wrapper.classList.add('ssuite-inline-search');
                input.addEventListener('input', syncSearch);
                // Tom Select emits update when it clears the query programmatically.
                input.addEventListener('update', syncSearch);
            }
            if (keepValue) {
                const syncPlaceholder = () => {
                    const value = control.getValue();
                    const selected = value && control.options[value];
                    if (control.control_input) control.control_input.placeholder = selected?.[control.settings.labelField] || placeholder || '';
                };
                control.on('change', syncPlaceholder);
                syncPlaceholder();
            }
            return control;
        };
    </script>
@endonce
