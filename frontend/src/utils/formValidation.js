export function showFormValidation(event, onError) {
  event.preventDefault();
  // Un fieldset también coincide con :invalid si alguno de sus campos falla.
  const field = event.currentTarget.querySelector("input:invalid, select:invalid, textarea:invalid");
  if (!field || event.target !== field) return;

  const label = field.labels?.[0]?.querySelector("span")?.textContent?.trim() || "campo";
  let message = field.validationMessage;
  if (field.validity.valueMissing) message = `Completá el campo «${label}».`;
  else if (field.validity.typeMismatch && field.type === "email") message = "Ingresá un correo electrónico válido.";
  else if (field.validity.patternMismatch && field.title) message = field.title;

  onError(message);
  field.focus();
}
