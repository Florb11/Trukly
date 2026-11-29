import { useState } from "react";
import { FiEye, FiEyeOff } from "react-icons/fi";
import FormInput from "./FormInput";

function PasswordInput(props) {
  const [visible, setVisible] = useState(false);

  return (
    <FormInput {...props} aria-label={props["aria-label"] || "Contraseña"} type={visible ? "text" : "password"}>
      <button type="button" className="form-password-toggle"
        onClick={() => setVisible((current) => !current)}
        aria-label={visible ? "Ocultar contraseña" : "Mostrar contraseña"}
        aria-pressed={visible} aria-controls={props.id}
        title={visible ? "Ocultar contraseña" : "Mostrar contraseña"}>
        {visible ? <FiEye aria-hidden="true" /> : <FiEyeOff aria-hidden="true" />}
      </button>
    </FormInput>
  );
}

export default PasswordInput;
