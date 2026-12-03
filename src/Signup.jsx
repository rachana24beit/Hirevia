
import { useState } from "react";
import "./Signup.css";

const API_URL = "http://localhost:5000/api/signup";

function Signup({ onBack }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const handleSignup = async (e) => {
    e.preventDefault();

    setMessage("");
    setIsSuccess(false);

    if (password.length < 8) {
      setMessage("Password must be at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setMessage("Passwords do not match.");
      return;
    }

    try {
      setIsLoading(true);

      const response = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name,
          email,
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Signup failed.");
      }

      setIsSuccess(true);
      setMessage(
        "Account created successfully! You can now login."
      );

      setName("");
      setEmail("");
      setPassword("");
      setConfirmPassword("");

    } catch (error) {
      console.error("Signup Error:", error);

      setMessage(
        error.message || "Unable to connect to the server."
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="signup-page">
      <div className="signup-card">

        <button
          type="button"
          className="signup-back"
          onClick={onBack}
        >
          ←
        </button>

        <img
          src="/hirevia-logo.png"
          alt="HIREVIA"
          className="signup-logo"
        />

        <p>Create your account and find your next opportunity.</p>

        <h2>Create Account</h2>

        <form onSubmit={handleSignup}>

          <label>Full Name</label>
          <input
            type="text"
            placeholder="Enter your full name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />

          <label>Email Address</label>
          <input
            type="email"
            placeholder="Enter your email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <label>Password</label>
          <input
            type="password"
            placeholder="Create a password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={8}
            required
          />

          <label>Confirm Password</label>
          <input
            type="password"
            placeholder="Confirm your password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            minLength={8}
            required
          />

          {message && (
            <p
              className="signup-message"
              style={{
                color: isSuccess ? "#69dba0" : "#ff8585",
              }}
            >
              {message}
            </p>
          )}

          <button
            type="submit"
            className="signup-submit"
            disabled={isLoading}
          >
            {isLoading ? "Creating Account..." : "Create Account →"}
          </button>

        </form>

        <p className="signup-login-text">
          Already have an account?{" "}
          <button type="button" onClick={onBack}>
            Login
          </button>
        </p>

      </div>
    </div>
  );
}

export default Signup;
