import "./FormInput.css";

function FormInput({ as: Element = "input", children, ...props }) {
  const handlePointerMove = (event) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty("--input-x", `${event.clientX - bounds.left}px`);
    event.currentTarget.style.setProperty("--input-y", `${event.clientY - bounds.top}px`);
  };

  return (
    <span className={`form-input-shell${children ? " form-input-shell--action" : ""}`} onPointerMove={handlePointerMove}>
      <Element {...props} />
      {children}
    </span>
  );
}

export default FormInput;
