import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../store/auth";
import { toErrorMessage } from "../utils/errors";
import { Button, FormField, TextInput } from "../components/FormField";
import toast from "react-hot-toast";

const demoAccounts = [
  { role: "Admin", email: "admin.demo@attendance.local", password: "Admin123!@#" },
  { role: "Lecturer", email: "lecturer.demo@attendance.local", password: "Lecturer123!@#" },
  { role: "Student 1", email: "student1.demo@attendance.local", password: "Student123!@#" },
  { role: "Student 2", email: "student2.demo@attendance.local", password: "Student123!@#" },
];

export function LoginPage() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setLoading(true);
      await signIn(email, password);
      toast.success("Welcome back!");
      navigate("/", { replace: true });
    } catch (err) {
      toast.error(toErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <section className="login-hero">
        <div>
          <p className="eyebrow" style={{ color: "rgba(255,255,255,0.76)" }}>
            Attendance operations
          </p>
          <h1>Run student attendance with fewer clicks and clearer decisions.</h1>
        </div>
        <p>Manage profiles, courses, enrollments, sessions, and attendance records from one focused dashboard.</p>
      </section>

      <div className="login-panel-wrap">
        <div style={{ marginBottom: 16 }}>
          <p className="eyebrow">Secure access</p>
          <h2 className="page-title">Sign in</h2>
          <p className="page-description">Use the seeded admin account to access the dashboard.</p>
        </div>

        <form onSubmit={onSubmit} className="card login-card">
          <FormField label="Email" htmlFor="email">
            <TextInput
              id="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin.demo@attendance.local"
              autoComplete="email"
            />
          </FormField>

          <FormField label="Password" htmlFor="password">
            <TextInput
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              autoComplete="current-password"
            />
          </FormField>

          <Button type="submit" disabled={!email || !password || loading}>
            {loading ? "Signing in..." : "Sign in"}
          </Button>

          <div className="form-hint">Only admins can access this dashboard.</div>
        </form>

        <div className="card audit-panel" style={{ marginTop: 16 }}>
          <h3>Demo login details</h3>
          <ul className="demo-list" aria-label="Demo accounts">
            {demoAccounts.map((account) => (
              <li key={account.email}>
                <strong>{account.role}</strong>
                <span>{account.email}</span>
                <code>{account.password}</code>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
