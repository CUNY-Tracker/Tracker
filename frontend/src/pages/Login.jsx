
import { Link } from "react-router-dom";
import { useAuth } from "react-oidc-context";
import "./Login.css";

const LoginIcon = () => (
  <svg
    width="28"
    height="28"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <rect x="3" y="3" width="18" height="18" rx="4" />
    <path d="M10 8l4 4-4 4" />
    <path d="M7 12h7" />
  </svg>
);

const Login = () => {
  const auth = useAuth();

  // Start a new login through Cognito Hosted UI
  const handleLogin = async () => {
    try {
      await auth.signinRedirect({
        prompt: "login",
      });
    } catch (error) {
      console.error("Login failed:", error);
    }
  };

  // Log out of Trackers and AWS Cognito
  const handleLogout = async () => {
    try {
      await auth.removeUser();

      const cognitoDomain = import.meta.env.VITE_COGNITO_DOMAIN;
      const clientId = import.meta.env.VITE_COGNITO_CLIENT_ID;

      if (cognitoDomain && clientId) {
        const logoutUrl = new URL(
          `${cognitoDomain.replace(/\/$/, "")}/logout`
        );

        logoutUrl.searchParams.set("client_id", clientId);
        logoutUrl.searchParams.set(
          "logout_uri",
          window.location.origin + "/"
        );

        window.location.assign(logoutUrl.toString());
      } else {
        window.location.assign("/");
      }
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  if (auth.isLoading) {
    return (
      <main className="login-page">
        <p className="login-loading">
          Checking login status...
        </p>
      </main>
    );
  }

  return (
    <main className="login-page">
      {/* Navigation */}
      <header className="login-nav">
        <Link to="/" className="login-logo">
          Trackers
        </Link>

        <Link to="/" className="login-nav-back">
          Back to Home
        </Link>
      </header>

      {/* Login area */}
      <section className="login-content">
        <div className="login-card">
          <div className="login-icon">
            <LoginIcon />
          </div>

          {auth.isAuthenticated ? (
            <>
              <h1 className="login-title">
                Welcome to Trackers!
              </h1>

              <p className="login-description">
                You are currently logged in.
              </p>

              <Link
                to="/home"
                className="login-submit"
              >
                <span>Go to Home</span>
                <span aria-hidden="true">→</span>
              </Link>

              <p className="login-switch-description">
                Want to switch between your Student and
                Poster accounts?
              </p>

              <button
                type="button"
                className="login-logout"
                onClick={handleLogout}
              >
                Log Out
              </button>
            </>
          ) : (
            <>
              <h1 className="login-title">
                Welcome Back
              </h1>

              <p className="login-description">
                Log in to Trackers to manage your
                internships and opportunities.
              </p>

              {auth.error && (
                <p className="login-error" role="alert">
                  {auth.error.message}
                </p>
              )}

              <button
                type="button"
                className="login-submit"
                onClick={handleLogin}
                disabled={auth.isLoading}
              >
                <span>Log In</span>
                <span aria-hidden="true">→</span>
              </button>

              <p className="login-signup">
                Don't have an account?{" "}
                <Link to="/register">
                  Create an account
                </Link>
              </p>
            </>
          )}
        </div>
      </section>
    </main>
  );
};

export default Login;
