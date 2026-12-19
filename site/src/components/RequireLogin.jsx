// The polite half of the lock: visitors see a message instead of the page.
// The real lock is on the API (the bouncer) and in the database (RLS).
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../auth/AuthContext.jsx";
import Loading from "./Loading.jsx";

export default function RequireLogin({ children, what }) {
  const { user, checking } = useAuth();
  const location = useLocation();

  if (checking) return <Loading label="Checking your pass" />;
  if (!user) {
    return (
      <section className="gate">
        <h1>Pit pass required</h1>
        <p>You need to be logged in to {what}.</p>
        <Link className="btn" to="/login" state={{ from: location.pathname }}>Log in or sign up</Link>
      </section>
    );
  }
  return children;
}
