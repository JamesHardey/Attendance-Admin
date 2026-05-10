import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../store/auth";

const navItems = [
  { to: "/", label: "Dashboard", end: true },
  { to: "/analytics", label: "Analytics" },
  { to: "/students", label: "Students" },
  { to: "/lecturers", label: "Lecturers" },
  { to: "/courses", label: "Courses" },
  { to: "/enrollments", label: "Enrollments" },
];

export function RootLayout() {
  const { signOut, profile } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand" aria-label="Attendance Admin">
          <div className="brand-mark">AA</div>
          <div>
            <h1 className="brand-title">Attendance Admin</h1>
            <div className="brand-subtitle">Operations console</div>
          </div>
        </div>

        <div className="profile-chip">
          <strong>{profile?.full_name ?? "Signed in user"}</strong>
          <span>{profile?.role ?? "admin"}</span>
        </div>

        <nav className="sidebar-nav" aria-label="Primary navigation">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
            >
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="card audit-panel" style={{ marginBottom: 12 }}>
            <h3>Role scoped</h3>
            <p>Admin tools are grouped by the people and courses they affect.</p>
          </div>
          <button
            className="button button-secondary"
            onClick={() => void signOut().then(() => navigate("/login"))}
          >
            Sign out
          </button>
        </div>
      </aside>
      <main className="main-shell">
        <Outlet />
      </main>
    </div>
  );
}
