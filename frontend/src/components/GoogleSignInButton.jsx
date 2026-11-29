import googleLogo from "../assets/google-g.png";
import "./GoogleSignInButton.css";

function GoogleSignInButton({ onClick, disabled = false, loading = false, type = "button", children = "Continuar con Google" }) {
  return (
    <button type={type} className="google-signin-button" onClick={onClick}
      disabled={disabled || loading} aria-busy={loading}>
      <img src={googleLogo} alt="" width="20" height="20" />
      <span>{loading ? "Conectando..." : children}</span>
    </button>
  );
}

export default GoogleSignInButton;
