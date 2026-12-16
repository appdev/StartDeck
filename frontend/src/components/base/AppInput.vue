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
  const input = event.target as HTMLInputElement;
  emit(
    "update:modelValue",
    controlValue(input.value, {
      ...props.modelModifiers,
      number: props.modelModifiers?.number || input.type === "number",
    }) as T,
  );
};
</script>

<template>
  <input
    v-bind="$attrs"
    class="sd-input"
    :value="modelValue"
    :aria-invalid="invalid ? 'true' : undefined"
    @input="updateValue"
  />
</template>
