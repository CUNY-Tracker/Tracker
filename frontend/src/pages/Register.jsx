
import { useState } from "react";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import { useAuth } from "react-oidc-context";
import {
  CognitoIdentityProviderClient,
  SignUpCommand,
  ConfirmSignUpCommand,
} from "@aws-sdk/client-cognito-identity-provider";
import "./Register.css";

const cognito = new CognitoIdentityProviderClient({
  region: "us-east-2",
});

const clientId = "1oebpjnmm9vbk0ieni45fk11fu";

const AccountIcon = () => (
  <svg
    width="34"
    height="34"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <circle cx="9" cy="7" r="4" />
    <path d="M2 21v-2a7 7 0 0 1 14 0v2" />
    <path d="M19 8v8M15 12h8" />
  </svg>
);

const Register = () => {
  const auth = useAuth();
  const [searchParams] = useSearchParams();

  const role =
    searchParams.get("role") === "poster"
      ? "poster"
      : "student";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [code, setCode] = useState("");
  const [needsConfirmation, setNeedsConfirmation] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const handleRegister = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError("");
    setMessage("");

    try {
      await cognito.send(
        new SignUpCommand({
          ClientId: clientId,
          Username: email.trim(),
          Password: password,
          UserAttributes: [
            {
              Name: "email",
              Value: email.trim(),
            },
            {
              Name: "custom:accountType",
              Value: role,
            },
          ],
        })
      );

      setNeedsConfirmation(true);
      setMessage("Check your email for a verification code.");
    } catch (err) {
      setError(err.message || "Registration failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleConfirm = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError("");
    setMessage("");

    try {
      await cognito.send(
        new ConfirmSignUpCommand({
          ClientId: clientId,
          Username: email.trim(),
          ConfirmationCode: code.trim(),
        })
      );

      setMessage("Account confirmed! You can now log in.");
      setNeedsConfirmation(false);
    } catch (err) {
      setError(err.message || "Verification failed.");
    } finally {
      setLoading(false);
    }
  };

  if (auth.isLoading) {
    return (
      <main className="register-page">
        <p className="register-loading">
          Checking account status...
        </p>
      </main>
    );
  }

  if (auth.isAuthenticated) {
    return <Navigate to="/home" replace />;
  }

  return (
    <main className="register-page">
      {/* Navigation */}
      <header className="register-nav">
        <Link to="/" className="register-logo">
          Trackers
        </Link>

        <Link to="/login" className="register-nav-login">
          Log In
        </Link>
      </header>

      {/* Registration area */}
      <section className="register-content">
        <div className="register-card">
          <div className="register-icon">
            <AccountIcon />
          </div>

          <h1 className="register-title">
            {needsConfirmation
              ? "Verify Your Email"
              : role === "poster"
              ? "Create Your Poster Account"
              : "Create Your Student Account"}
          </h1>

          <p className="register-description">
            {needsConfirmation
              ? "Enter the verification code sent to your email."
              : role === "poster"
              ? "Join Trackers and start sharing internship opportunities."
              : "Join Trackers and start discovering internship opportunities."}
          </p>

          {error && (
            <p className="register-error" role="alert">
              {error}
            </p>
          )}

          {message && (
            <p className="register-message" role="status">
              {message}
            </p>
          )}

          {!needsConfirmation ? (
            <form
              className="register-form"
              onSubmit={handleRegister}
            >
              <div className="register-field">
                <label htmlFor="email">Email</label>
                <input
                  id="email"
                  type="email"
                  placeholder="Enter your email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div className="register-field">
                <label htmlFor="password">
                  Password
                </label>

                <div className="register-password-wrapper">
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Create a password"
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) =>
                      setPassword(e.target.value)
                    }
                    required
                  />

                  <button
                    type="button"
                    className="register-password-toggle"
                    onClick={() =>
                      setShowPassword(!showPassword)
                    }
                    aria-label={
                      showPassword
                        ? "Hide password"
                        : "Show password"
                    }
                    aria-pressed={showPassword}
                  >
                    {showPassword ? (
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M3 3l18 18" />
                        <path d="M10.6 10.7a2 2 0 0 0 2.7 2.7" />
                        <path d="M9.9 5.2A11 11 0 0 1 12 5c5 0 9 7 9 7a15 15 0 0 1-3 3.6" />
                        <path d="M6.2 6.3C3.7 8 2 12 2 12s4 7 10 7c1.5 0 2.9-.3 4.1-1" />
                      </svg>
                    ) : (
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z" />
                        <circle cx="12" cy="12" r="3" />
                      </svg>
                    )}
                  </button>
                </div>
              </div>

              <button
                className="register-submit"
                type="submit"
                disabled={loading}
              >
                <span>
                  {loading
                    ? "Please wait..."
                    : "Create Account"}
                </span>
                {!loading && <span aria-hidden="true">→</span>}
              </button>
            </form>
          ) : (
            <form
              className="register-form"
              onSubmit={handleConfirm}
            >
              <div className="register-field">
                <label htmlFor="code">
                  Verification Code
                </label>
                <input
                  id="code"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  placeholder="Enter verification code"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  required
                />
              </div>

              <button
                className="register-submit"
                type="submit"
                disabled={loading}
              >
                <span>
                  {loading
                    ? "Verifying..."
                    : "Confirm Account"}
                </span>
                {!loading && <span aria-hidden="true">→</span>}
              </button>
            </form>
          )}

          <p className="register-signin">
            Already have an account?{" "}
            <Link to="/login">Log In</Link>
          </p>
        </div>
      </section>
    </main>
  );
};

export default Register;
