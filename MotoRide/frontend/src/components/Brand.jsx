import { Link } from "react-router";

function Brand({ compact = false }) {
  return (
    <div className={`brand-lockup${compact ? " brand-lockup--compact" : ""}`}>
      <Link to="/" className="brand-lockup__link" aria-label="MotoRide, accueil">
        <img src="/motoride-mark.svg" alt="" className="brand-lockup__mark" />
        <span className="brand-lockup__wordmark">
          Moto<span>Ride</span>
          {!compact && <small>La route, en toute liberté.</small>}
        </span>
      </Link>
    </div>
  );
}

export default Brand;
