import googleLogo from "../assets/google-g.png";
import "./GoogleSignInButton.css";

function GoogleSignInButton({ onClick, disabled = false, loading = false }) {
  return (
    <button type="button" className="google-signin-button" onClick={onClick}
      disabled={disabled || loading} aria-busy={loading}>
      <img src={googleLogo} alt="" width="20" height="20" />
      <span>{loading ? "Conectando..." : "Continuar con Google"}</span>
    </button>
  );
}

export default GoogleSignInButton;
