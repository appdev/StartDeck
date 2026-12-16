// @vitest-environment jsdom
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import AppButton from "./AppButton.vue";
import AppInput from "./AppInput.vue";
import AppSelect from "./AppSelect.vue";
import AppIconButton from "./AppIconButton.vue";

describe("shared form control semantics", () => {
  it("keeps native password and autocomplete attributes without changing input text", async () => {
    const wrapper = mount(AppInput, {
      props: { modelValue: "" },
      attrs: {
        type: "password",
        autocomplete: "new-password",
        name: "credential",
      },
    });
    await wrapper.get("input").setValue("  example value  ");
    expect(wrapper.emitted("update:modelValue")).toEqual([
      ["  example value  "],
    ]);
    expect(wrapper.attributes("type")).toBe("password");
    expect(wrapper.attributes("autocomplete")).toBe("new-password");
  });

  it("preserves number and empty input behavior", async () => {
    const wrapper = mount(AppInput, {
      props: { modelValue: 5, modelModifiers: { number: true } },
      attrs: { type: "number", min: "1", max: "1440" },
    });
    await wrapper.get("input").setValue("30");
    await wrapper.get("input").setValue("");
    expect(wrapper.emitted("update:modelValue")).toEqual([[30], [""]]);
  });

  it("emits numeric selections and exposes invalid state", async () => {
    const wrapper = mount(AppSelect, {
      props: {
        modelValue: 30,
        modelModifiers: { number: true },
        invalid: true,
      },
      slots: {
        default: '<option value="30">30</option><option value="50">50</option>',
      },
    });
    await wrapper.get("select").setValue("50");
    expect(wrapper.emitted("update:modelValue")).toEqual([[50]]);
    expect(wrapper.attributes("aria-invalid")).toBe("true");
  });

  it("handles native boolean disabled props and busy actions", async () => {
    const wrapper = mount(AppButton, { props: { disabled: true } });
    expect(wrapper.element.disabled).toBe(true);
    await wrapper.setProps({ disabled: false });
    expect(wrapper.element.disabled).toBe(false);
    await wrapper.setProps({ busy: true });
    expect(wrapper.element.disabled).toBe(true);
    expect(wrapper.attributes("aria-busy")).toBe("true");
  });

  it("requires a readable name for icon actions and forwards clicks", async () => {
    const wrapper = mount(AppIconButton, { props: { label: "关闭配置" } });
    expect(wrapper.get("button").attributes("aria-label")).toBe("关闭配置");
    await wrapper.get("button").trigger("click");
    expect(wrapper.emitted("click")).toHaveLength(1);
  });
});
