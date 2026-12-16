<script setup lang="ts" generic="T extends string | number = string">
import { controlValue, type ControlModifiers } from "./controlValue";

defineOptions({ inheritAttrs: false });
const props = defineProps<{
  modelValue?: T;
  modelModifiers?: ControlModifiers;
  invalid?: boolean;
}>();
const emit = defineEmits<{
  "update:modelValue": [value: T];
}>();
const updateValue = (event: Event) => {
  const select = event.target as HTMLSelectElement;
  emit(
    "update:modelValue",
    controlValue(select.value, props.modelModifiers) as T,
  );
};
</script>

<template>
  <select
    v-bind="$attrs"
    class="sd-select"
    :value="modelValue"
    :aria-invalid="invalid ? 'true' : undefined"
    @change="updateValue"
  >
    <slot />
  </select>
</template>
