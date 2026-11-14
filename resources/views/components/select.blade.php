@props(['name' => null, 'id' => null, 'label' => null, 'multiple' => false, 'searchable' => true, 'wrap' => true, 'showError' => true])
@php
    $id = $id ?? $name;
    $fieldName = $name && $multiple && ! str_ends_with($name, '[]') ? $name.'[]' : $name;
    $errorName = $name ? rtrim(preg_replace('/\[(.*?)\]/', '.$1', $name), '.') : null;
@endphp
{{-- Existing labels, wrappers and attributes remain supported. New compact
     filters can opt out of the wrapper without changing the select's behavior. --}}
@if ($wrap)<div>@endif
    @if ($label)
        <label for="{{ $id }}" class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{{ $label }}</label>
    @endif
    <select @if ($fieldName) name="{{ $fieldName }}" @endif @if ($id) id="{{ $id }}" @endif @if ($multiple) multiple @endif
        @if (! $searchable) data-nosearch @endif
        {{ $attributes->merge(['class' => 'js-select w-full rounded-lg border-gray-300 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 text-sm']) }}>
        {{ $slot }}
    </select>
    @if ($showError && $errorName)
        @error($errorName)<p class="mt-1 text-xs text-red-600 dark:text-red-400">{{ $message }}</p>@enderror
    @endif
@if ($wrap)</div>@endif
