export interface ControlModifiers {
  number?: boolean;
  trim?: boolean;
}

export const controlValue = (
  value: string,
  modifiers: ControlModifiers = {},
) => {
  const text = modifiers.trim ? value.trim() : value;
  if (!modifiers.number) return text;
  const number = Number.parseFloat(text);
  return Number.isNaN(number) ? text : number;
};
