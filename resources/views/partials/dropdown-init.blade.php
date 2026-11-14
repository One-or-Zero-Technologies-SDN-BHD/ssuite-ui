{{-- Pages without the app bundle still get the same static controls. --}}
@once
<script nonce="{{ $cspNonce ?? '' }}">
    (() => {
        const boot = () => {
            if (typeof window.initializeDropdowns === 'function') return window.initializeDropdowns(document);
            document.querySelectorAll('select.tom-select:not([data-defer-tom]), select.js-select:not([data-defer-tom])')
                .forEach(el => window.initTomSelect?.(el));
        };
        if (document.readyState === 'complete') boot();
        else document.addEventListener('DOMContentLoaded', boot, { once: true });
    })();
</script>
@endonce
