
import { useState, useEffect } from "react";

const API_URL = "http://localhost:5000/api/profile";

function Profile({ user, onBack, onSave }) {
  const [form, setForm] = useState({
    name: user?.name || "",
    email: user?.email || "",
    phone: "",
    location: "",
    education: "",
    skills: "",
    about: "",
  });

  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [message, setMessage] = useState("");

  // Load saved profile from database
  useEffect(() => {
    const fetchProfile = async () => {
      if (!user?.id) {
        setMessage("User ID not found. Please login again.");
        setFetching(false);
        return;
      }

      try {
        const response = await fetch(`${API_URL}/${user.id}`);
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to load profile");
        }

        setForm({
          name: data.profile.name || "",
          email: data.profile.email || "",
          phone: data.profile.phone || "",
          location: data.profile.location || "",
          education: data.profile.education || "",
          skills: data.profile.skills || "",
          about: data.profile.about || "",
        });
      } catch (error) {
        setMessage(error.message);
      } finally {
        setFetching(false);
      }
    };

    fetchProfile();
  }, [user?.id]);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  // Save profile to database
  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");

    if (!user?.id) {
      setMessage("Please login again.");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(`${API_URL}/${user.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(form),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to save profile");
      }

      onSave?.(data.profile);
      setMessage("Profile saved successfully!");
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  };

  const inputStyle = {
    width: "100%",
    padding: "13px 15px",
    marginTop: "8px",
    border: "1px solid #39334f",
    borderRadius: "10px",
    background: "#171329",
    color: "white",
    fontSize: "14px",
    outline: "none",
  };

  const labelStyle = {
    display: "block",
    color: "#d8d2e8",
    fontSize: "14px",
    marginTop: "20px",
  };

  return (
    <div style={{
      minHeight: "100vh",
      background: "#0d0a19",
      color: "white",
      padding: "35px 20px",
      fontFamily: "inherit"
    }}>
      <div style={{ maxWidth: "720px", margin: "auto" }}>

        <button onClick={onBack} style={{
          background: "transparent",
          color: "#c4a5ff",
          border: "none",
          cursor: "pointer",
          fontSize: "16px",
          marginBottom: "25px"
        }}>
          ← Back to Dashboard
        </button>

        <h1 style={{ fontSize: "32px" }}>My Profile</h1>

        <p style={{ color: "#aaa3bd", marginTop: "8px" }}>
          Build your professional profile on HIREVIA.
        </p>

        {fetching ? (
          <p style={{ marginTop: "30px", color: "#c4a5ff" }}>
            Loading your profile...
          </p>
        ) : (
          <form onSubmit={handleSubmit} style={{
            background: "#171329",
            border: "1px solid #302943",
            borderRadius: "18px",
            padding: "28px",
            marginTop: "28px"
          }}>

            <label style={labelStyle}>Full Name</label>
            <input
              style={inputStyle}
              name="name"
              value={form.name}
              onChange={handleChange}
              placeholder="Enter your full name"
              required
            />

            <label style={labelStyle}>Email Address</label>
            <input
              style={inputStyle}
              name="email"
              type="email"
              value={form.email}
              onChange={handleChange}
              placeholder="Enter your email"
              required
            />

            <label style={labelStyle}>Phone Number</label>
            <input
              style={inputStyle}
              name="phone"
              value={form.phone}
              onChange={handleChange}
              placeholder="Enter your phone number"
            />

            <label style={labelStyle}>Location</label>
            <input
              style={inputStyle}
              name="location"
              value={form.location}
              onChange={handleChange}
              placeholder="e.g. Mumbai, India"
            />

            <label style={labelStyle}>Education</label>
            <input
              style={inputStyle}
              name="education"
              value={form.education}
              onChange={handleChange}
              placeholder="e.g. B.Tech Computer Science"
            />

            <label style={labelStyle}>Skills</label>
            <input
              style={inputStyle}
              name="skills"
              value={form.skills}
              onChange={handleChange}
              placeholder="e.g. HTML, CSS, React, Python"
            />

            <label style={labelStyle}>About Me</label>
            <textarea
              style={{
                ...inputStyle,
                minHeight: "110px",
                resize: "vertical"
              }}
              name="about"
              value={form.about}
              onChange={handleChange}
              placeholder="Write a short introduction about yourself..."
            />

            {message && (
              <p style={{
                marginTop: "18px",
                color: message === "Profile saved successfully!"
                  ? "#69dba0"
                  : "#ff8585",
                fontSize: "14px"
              }}>
                {message}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              style={{
                width: "100%",
                padding: "15px",
                marginTop: "28px",
                border: "none",
                borderRadius: "10px",
                background: "linear-gradient(90deg, #9364ed, #c16cf2)",
                color: "white",
                fontSize: "15px",
                fontWeight: "bold",
                cursor: loading ? "not-allowed" : "pointer",
                opacity: loading ? 0.7 : 1
              }}
            >
              {loading ? "Saving..." : "Save Profile →"}
            </button>

          </form>
        )}
      </div>
    </div>
  );
}

export default Profile;
