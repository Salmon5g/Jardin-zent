<script setup lang="ts">
withDefaults(
  defineProps<{
    size?: number
  }>(),
  {
    size: 28
  }
)
</script>

<template>
  <svg
    :width="size"
    :height="size"
    viewBox="0 0 64 64"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    <!-- Pétalos posteriores -->
    <ellipse cx="32" cy="18" rx="11" ry="15" fill="#BD60BE" />
    <ellipse cx="18" cy="40" rx="10" ry="13" transform="rotate(-34 18 40)" fill="#BD60BE" />
    <ellipse cx="46" cy="40" rx="10" ry="13" transform="rotate(34 46 40)" fill="#BD60BE" />
    <!-- Pétalos laterales amplios (Phalaenopsis) -->
    <ellipse cx="18" cy="27" rx="15" ry="11" transform="rotate(-16 18 27)" fill="#E4BAE0" />
    <ellipse cx="46" cy="27" rx="15" ry="11" transform="rotate(16 46 27)" fill="#E4BAE0" />
    <!-- Nervaduras violetas -->
    <path d="M18 27C22 26 26 27 29 29" stroke="#7A0B80" stroke-width="1.6" stroke-linecap="round" opacity="0.65" />
    <path d="M46 27C42 26 38 27 35 29" stroke="#7A0B80" stroke-width="1.6" stroke-linecap="round" opacity="0.65" />
    <path d="M32 14V25" stroke="#7A0B80" stroke-width="1.6" stroke-linecap="round" opacity="0.55" />
    <!-- Labelo central (corazón ciruela profundo) -->
    <path
      d="M32 25C36.5 25 40 28.5 40 33C40 38.5 35.8 44 32 48C28.2 44 24 38.5 24 33C24 28.5 27.5 25 32 25Z"
      fill="#4F0A31"
    />
    <ellipse cx="32" cy="31" rx="4.2" ry="3.2" fill="#7A0B80" />
    <circle cx="32" cy="30.5" r="1.7" fill="#F3F2EC" />
  </svg>
</template>
