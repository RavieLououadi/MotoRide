import { useMemo, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router";
import { useAuth } from "../context/useAuth";
import Brand from "./Brand";
import ProfileAvatar from "./ProfileAvatar";
import PageGuide from "./PageGuide";
import { useTheme } from "../context/useTheme";

const navigationByRole = {
  CLIENT: [
    { label: "Accueil", path: "/client", end: true },
    { label: "Réserver une course", path: "/rides/new" },
    { label: "Mes courses", path: "/rides/history" },
    { label: "Mon profil", path: "/client/profile" }
  ],
  CONDUCTEUR: [
    { label: "Accueil", path: "/driver", end: true },
    { label: "Mes motos", path: "/driver/motos" },
    { label: "Historique", path: "/driver/history" },
    { label: "Évaluations", path: "/driver/evaluations" },
    { label: "Revenus & statistiques", path: "/driver/statistics" },
    { label: "Mon profil", path: "/driver/profile" }
  ],
  ADMIN: [
    { label: "Vue d’ensemble", path: "/admin", end: true },
    { label: "Utilisateurs", path: "/admin/users" },
    { label: "Conducteurs", path: "/admin/drivers" },
    { label: "Validation des motos", path: "/admin/motos" }
  ]
};

const roleLabels = {
  CLIENT: "Espace client",
  CONDUCTEUR: "Espace conducteur",
  ADMIN: "Administration"
};

function getPageTitle(pathname, role) {
  const exactTitles = {
    "/client": "Votre espace MotoRide",
    "/client/profile": "Mon profil",
    "/rides/new": "Réserver une course",
    "/rides/history": "Historique des courses",
    "/driver": "Votre activité",
    "/driver/profile": "Mon profil conducteur",
    "/driver/motos": "Mes motos",
    "/driver/history": "Historique des courses",
    "/driver/evaluations": "Mes évaluations",
    "/driver/statistics": "Revenus & statistiques",
    "/admin": "Vue d’ensemble",
    "/admin/users": "Gestion des utilisateurs",
    "/admin/drivers": "Gestion des conducteurs",
    "/admin/motos": "Validation des motos"
  };

  if (exactTitles[pathname]) {
    return exactTitles[pathname];
  }

  if (role === "CLIENT" && pathname.startsWith("/rides/")) {
    return "Suivi de votre course";
  }

  return roleLabels[role] || "MotoRide";
}

function AppShell({ role }) {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const navigation = useMemo(() => navigationByRole[role] || [], [role]);
  const [search, setSearch] = useState("");

  const searchResults = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("fr");

    if (!query) {
      return [];
    }

    return navigation
      .filter((item) => item.label.toLocaleLowerCase("fr").includes(query))
      .slice(0, 4);
  }, [navigation, search]);

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className={`app-shell app-shell--${role?.toLowerCase() || "guest"}`}>
      <aside className="app-sidebar">
        <Brand />

        <div className="app-sidebar__section-label">
          {roleLabels[role]}
        </div>

        <nav className="app-navigation" aria-label={`Navigation ${roleLabels[role]}`}>
          {navigation.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.end}
              className={({ isActive }) =>
                `app-navigation__link${isActive ? " is-active" : ""}`
              }
            >
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="app-sidebar__account">
          <Link
            to={role === "CONDUCTEUR" ? "/driver/profile" : role === "ADMIN" ? "/admin" : "/client/profile"}
            className="account-summary"
          >
            <ProfileAvatar user={user} size="small" className="account-summary__avatar" />
            <span className="account-summary__details">
              <strong>{[user?.prenom, user?.nom].filter(Boolean).join(" ") || "Compte MotoRide"}</strong>
              <small>{user?.email || roleLabels[role]}</small>
            </span>
          </Link>
          <button
            type="button"
            className="app-sidebar__theme"
            onClick={toggleTheme}
            aria-pressed={theme === "dark"}
          >
            <span>{theme === "dark" ? "Mode clair" : "Mode sombre"}</span>
          </button>
          <button
            type="button"
            className="app-sidebar__logout"
            onClick={handleLogout}
          >
            Déconnexion
          </button>
        </div>
      </aside>

      <div className="app-workspace">
        <header className="app-topbar">
          <div className="app-topbar__context">
            <span className="app-topbar__eyebrow">{roleLabels[role]}</span>
            <p className="app-topbar__title">{getPageTitle(location.pathname, role)}</p>
          </div>

          <div className="app-topbar__search">
            <label htmlFor="workspace-search" className="visually-hidden">
              Rechercher dans la navigation
            </label>
            <span aria-hidden="true">⌕</span>
            <input
              id="workspace-search"
              type="search"
              placeholder="Rechercher une page..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && searchResults[0]) {
                  navigate(searchResults[0].path);
                  setSearch("");
                }
              }}
            />
            {search && (
              <div className="app-topbar__search-results" role="listbox" aria-label="Pages correspondantes">
                {searchResults.length ? searchResults.map((item) => (
                  <Link
                    key={item.path}
                    to={item.path}
                    role="option"
                    aria-selected="false"
                    onClick={() => setSearch("")}
                  >
                    {item.label}<span aria-hidden="true">→</span>
                  </Link>
                )) : (
                  <p>Aucune page correspondante</p>
                )}
              </div>
            )}
          </div>

          <div className="app-topbar__actions">
            <button
              type="button"
              className="theme-toggle"
              onClick={toggleTheme}
              aria-label={theme === "dark" ? "Activer le mode clair" : "Activer le mode sombre"}
              aria-pressed={theme === "dark"}
            >
              {theme === "dark" ? "Clair" : "Sombre"}
            </button>
            <Link
              to={role === "CONDUCTEUR" ? "/driver/profile" : role === "ADMIN" ? "/admin" : "/client/profile"}
              className="app-topbar__profile"
              aria-label={`Ouvrir le profil de ${[user?.prenom, user?.nom].filter(Boolean).join(" ") || "mon compte"}`}
            >
              <ProfileAvatar user={user} size="small" />
              <span>
                <strong>{[user?.prenom, user?.nom].filter(Boolean).join(" ") || "Mon compte"}</strong>
                <small>{roleLabels[role]}</small>
              </span>
              <span className="app-topbar__profile-chevron" aria-hidden="true">⌄</span>
            </Link>
            <button type="button" className="app-logout" onClick={handleLogout}>
              <span aria-hidden="true">↗</span>
              <span>Déconnexion</span>
            </button>
          </div>
        </header>

        <div className="app-content" key={location.pathname}>
          <PageGuide />
          <Outlet />
        </div>

        <footer className="app-footer">
          <span>© {new Date().getFullYear()} MotoRide</span>
          <span>Chaque trajet commence ici.</span>
        </footer>
      </div>
    </div>
  );
}

export default AppShell;
