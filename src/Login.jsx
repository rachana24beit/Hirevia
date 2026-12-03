
import { useState } from "react";
import "./Login.css";

const API_URL = "http://localhost:5000/api/login";

function Login({ onBack, onSignup, onLoginSuccess }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setMessage("");
    setIsSuccess(false);

    try {
      setIsLoading(true);

      const response = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Login failed.");
      }

      setIsSuccess(true);
      setMessage(`Welcome back, ${data.user.name}!`);

      // Send user details AND JWT token to App.jsx
      onLoginSuccess?.({
        ...data.user,
        token: data.token,
      });

    } catch (error) {
      console.error("Login Error:", error);
      setMessage(error.message || "Unable to connect to server.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <button
          type="button"
          className="back-arrow"
          onClick={onBack}
          aria-label="Back to home"
        >
          ←
        </button>

        <img
          src="/hirevia-logo.png"
          alt="HIREVIA"
          className="login-logo"
        />

        <p className="login-subtitle">
          Welcome back! Find your next opportunity.
        </p>

        <h2>Login to your account</h2>

        <form onSubmit={handleLogin}>
          <label>Email Address</label>

          <input
            type="email"
            placeholder="Enter your email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setMessage("");
            }}
            required
          />

          <label>Password</label>

          <input
            type="password"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              setMessage("");
            }}
            required
          />

          {message && (
            <p
              className="login-message"
              style={{
                color: isSuccess ? "#69dba0" : "#ff8585",
              }}
            >
              {message}
            </p>
          )}

          <button type="submit" disabled={isLoading}>
            {isLoading ? "Logging in..." : "Login →"}
          </button>
        </form>

        <p className="signup-text">
          Don't have an account?{" "}
          <button type="button" onClick={onSignup}>
            Sign Up
          </button>
        </p>
      </div>
    </div>
  );
}

export default Login;
