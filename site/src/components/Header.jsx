import { NavLink, Link, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext.jsx";

export default function Header() {
  const { user, logOut } = useAuth();
  const navigate = useNavigate();

  async function handleLogOut() {
    await logOut();
    navigate("/");
  }

  return (
    <header className="site-header">
      <Link to="/" className="brand" aria-label="Mos Espa Grand Arena, home">
        <span className="suns" aria-hidden="true"><i /><i /></span>
        <span className="brand-name">Mos Espa<br />Grand Arena</span>
      </Link>

      <nav className="nav" aria-label="Main">
        <NavLink to="/" end>Races</NavLink>
        <NavLink to="/pilots">Pilots</NavLink>
        <NavLink to="/hangar">My hangar</NavLink>
        <NavLink to="/my-bets">My bets</NavLink>
      </nav>

      <div className="who">
        {user ? (
          <>
            <span className="who-email" title={user.email}>{user.email}</span>
            <button type="button" className="btn ghost small" onClick={handleLogOut}>Log out</button>
          </>
        ) : (
          <Link to="/login" className="btn small">Log in</Link>
        )}
      </div>
    </header>
  );
}
