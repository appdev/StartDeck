<script setup lang="ts">
import AppButton from "./AppButton.vue";

withDefaults(
  defineProps<{
    label: string;
    variant?: "primary" | "secondary" | "danger" | "danger-soft" | "ghost";
    busy?: boolean;
  }>(),
  { variant: "ghost", busy: false },
);
</script>

<template>
  <AppButton
    :aria-label="label"
    :title="label"
    :variant="variant"
    :busy="busy"
    class="sd-app-icon-button"
  >
    <slot />
  </AppButton>
</template>
