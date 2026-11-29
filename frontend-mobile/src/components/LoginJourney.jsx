import { FiCheck, FiMapPin, FiTruck } from "react-icons/fi";

export default function LoginJourney() {
  return <div className="login-journey" aria-hidden="true">
    <svg className="login-journey__scene" viewBox="0 0 400 150" fill="none">
      <defs><linearGradient id="journey-body" x1="135" y1="46" x2="230" y2="110" gradientUnits="userSpaceOnUse"><stop stopColor="#3cc5ed" /><stop offset="1" stopColor="#0877b6" /></linearGradient></defs>
      <path d="M12 125h376" className="login-journey__ground" />
      <path d="M34 105c40-70 75 14 124-21S261 20 364 69" className="login-journey__route" />
      <g className="login-journey__truck">
        <rect x="111" y="49" width="130" height="58" rx="8" fill="url(#journey-body)" />
        <path d="M241 68h29l22 24v21h-51V68Z" fill="#075b91" />
        <path d="M249 75h17l15 17h-32V75Z" fill="#c4efff" />
        <path d="M107 111h189" stroke="#133a56" strokeWidth="7" strokeLinecap="round" />
        <circle cx="140" cy="114" r="13" fill="#12344e" /><circle cx="140" cy="114" r="6" fill="#a4dbef" />
        <circle cx="268" cy="114" r="13" fill="#12344e" /><circle cx="268" cy="114" r="6" fill="#a4dbef" />
        <path d="m163 68 13-7 13 7v17l-13 8-13-8V68Zm0 0 13 8 13-8m-13 8v17" stroke="#e7faff" strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M286 102h6" stroke="#ffe6a1" strokeWidth="4" />
      </g>
      <g className="login-journey__lane" stroke="#8fcde6" strokeWidth="3" strokeLinecap="round"><path d="M22 138h28m43 0h28m43 0h28m43 0h28m43 0h28m43 0h28" /></g>
    </svg>
    <span className="login-journey__pin"><FiMapPin /></span>
    <div className="login-journey__status"><span><FiTruck /></span><div><strong>Todo en una sola vista</strong><small>Viajes · Flota · Reportes</small></div><FiCheck /></div>
  </div>;
}
