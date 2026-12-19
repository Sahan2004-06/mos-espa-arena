import { Routes, Route, Link } from "react-router-dom";
import Header from "./components/Header.jsx";
import RequireLogin from "./components/RequireLogin.jsx";
import Home from "./pages/Home.jsx";
import Race from "./pages/Race.jsx";
import Pilots from "./pages/Pilots.jsx";
import Login from "./pages/Login.jsx";
import Hangar from "./pages/Hangar.jsx";
import MyBets from "./pages/MyBets.jsx";

export default function App() {
  return (
    <>
      <div className="sky" aria-hidden="true" />
      <Header />
      <main className="page">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/races/:id" element={<Race />} />
          <Route path="/pilots" element={<Pilots />} />
          <Route path="/login" element={<Login />} />
          <Route
            path="/hangar"
            element={<RequireLogin what="register and manage your own pilots"><Hangar /></RequireLogin>}
          />
          <Route
            path="/my-bets"
            element={<RequireLogin what="see your bets"><MyBets /></RequireLogin>}
          />
          <Route
            path="*"
            element={<section className="gate"><h1>Lost in the dune sea</h1><p>That page does not exist.</p><Link className="btn" to="/">Back to the races</Link></section>}
          />
        </Routes>
      </main>
      <footer className="site-footer">
        <p>Republic credits here are pretend. No real money is ever bet. A CSC 436 fan project, not affiliated with Lucasfilm.</p>
      </footer>
    </>
  );
}
