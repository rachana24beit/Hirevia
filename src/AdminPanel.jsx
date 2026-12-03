
import { useEffect, useState } from "react";

const API_URL = "http://localhost:5000";

const emptyJob = {
  company: "",
  title: "",
  location: "",
  job_type: "Full time",
  salary: "",
  description: "",
};

function AdminPanel({ user, onBack }) {
  const [jobs, setJobs] = useState([]);
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState(emptyJob);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [usersLoading, setUsersLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const headers = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${user.token}`,
  };

  const fetchJobs = async () => {
    try {
      setLoading(true);

      const response = await fetch(`${API_URL}/api/jobs`);
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load jobs.");
      }

      setJobs(data.jobs || []);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchUsers = async () => {
    try {
      setUsersLoading(true);

      const response = await fetch(`${API_URL}/api/admin/users`, {
        headers,
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load users.");
      }

      setUsers(data.users || []);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setUsersLoading(false);
    }
  };

  useEffect(() => {
    fetchJobs();
    fetchUsers();
  }, []);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");

    try {
      setSaving(true);

      const url = editingId
        ? `${API_URL}/api/admin/jobs/${editingId}`
        : `${API_URL}/api/admin/jobs`;

      const response = await fetch(url, {
        method: editingId ? "PUT" : "POST",
        headers,
        body: JSON.stringify(form),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to save job.");
      }

      setMessage(
        editingId
          ? "Job updated successfully!"
          : "Job added successfully!"
      );

      setForm(emptyJob);
      setEditingId(null);
      await fetchJobs();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (job) => {
    setEditingId(job.id);

    setForm({
      company: job.company || "",
      title: job.title || "",
      location: job.location || "",
      job_type: job.job_type || "Full time",
      salary: job.salary || "",
      description: job.description || "",
    });

    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this job?")) {
      return;
    }

    try {
      const response = await fetch(`${API_URL}/api/admin/jobs/${id}`, {
        method: "DELETE",
        headers,
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to delete job.");
      }

      setMessage("Job deleted successfully!");
      await fetchJobs();
    } catch (error) {
      setMessage(error.message);
    }
  };

  const inputStyle = {
    width: "100%",
    padding: "13px",
    marginTop: "8px",
    marginBottom: "17px",
    borderRadius: "9px",
    border: "1px solid #393451",
    background: "#100e21",
    color: "white",
    boxSizing: "border-box",
  };

  const buttonStyle = {
    padding: "11px 18px",
    border: "none",
    borderRadius: "9px",
    background: "linear-gradient(90deg, #8967ff, #bd69ff)",
    color: "white",
    cursor: "pointer",
    fontWeight: "bold",
  };

  const sectionStyle = {
    background: "#151329",
    border: "1px solid #302b4c",
    borderRadius: "16px",
    padding: "25px",
    marginTop: "30px",
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#090817",
        color: "white",
        padding: "35px 7%",
        fontFamily: "Space Grotesk, sans-serif",
      }}
    >
      <header
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "15px",
          borderBottom: "1px solid #29263d",
          paddingBottom: "22px",
        }}
      >
        <img
          src="/hirevia-logo.png"
          alt="HIREVIA"
          style={{ width: "165px" }}
        />

        <button onClick={onBack} style={buttonStyle}>
          ← Dashboard
        </button>
      </header>

      <main style={{ maxWidth: "1000px", margin: "45px auto" }}>
        <p style={{ color: "#a58bff" }}>HIREVIA ADMINISTRATION</p>

        <h1 style={{ fontSize: "38px" }}>Admin Panel ⚙️</h1>

        <p style={{ color: "#aaa6bd" }}>
          Manage jobs and registered users on your portal.
        </p>

        {/* Dashboard Statistics */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
            gap: "18px",
            marginTop: "30px",
          }}
        >
          <div style={sectionStyle}>
            <p style={{ color: "#aaa6bd" }}>Total Registered Users</p>
            <h2 style={{ fontSize: "34px", color: "#bd9aff" }}>
              {usersLoading ? "..." : users.length}
            </h2>
          </div>

          <div style={sectionStyle}>
            <p style={{ color: "#aaa6bd" }}>Total Job Listings</p>
            <h2 style={{ fontSize: "34px", color: "#bd9aff" }}>
              {loading ? "..." : jobs.length}
            </h2>
          </div>
        </div>

        {/* Add and Edit Job */}
        <section style={sectionStyle}>
          <h2>{editingId ? "Edit Job" : "Add New Job"}</h2>

          <form onSubmit={handleSubmit}>
            <label>Company Name</label>
            <input
              name="company"
              value={form.company}
              onChange={handleChange}
              placeholder="Enter company name"
              style={inputStyle}
              required
            />

            <label>Job Title</label>
            <input
              name="title"
              value={form.title}
              onChange={handleChange}
              placeholder="Enter job title"
              style={inputStyle}
              required
            />

            <label>Location</label>
            <input
              name="location"
              value={form.location}
              onChange={handleChange}
              placeholder="Enter location"
              style={inputStyle}
              required
            />

            <label>Job Type</label>
            <select
              name="job_type"
              value={form.job_type}
              onChange={handleChange}
              style={inputStyle}
            >
              <option>Full time</option>
              <option>Part time</option>
              <option>Internship</option>
              <option>Contract</option>
            </select>

            <label>Salary</label>
            <input
              name="salary"
              value={form.salary}
              onChange={handleChange}
              placeholder="Example: ₹5–8 LPA"
              style={inputStyle}
              required
            />

            <label>Job Description</label>
            <textarea
              name="description"
              value={form.description}
              onChange={handleChange}
              placeholder="Enter job description"
              rows="5"
              style={{ ...inputStyle, resize: "vertical" }}
              required
            />

            <button type="submit" disabled={saving} style={buttonStyle}>
              {saving
                ? "Saving..."
                : editingId
                  ? "Update Job"
                  : "Add Job"}
            </button>

            {editingId && (
              <button
                type="button"
                onClick={() => {
                  setEditingId(null);
                  setForm(emptyJob);
                }}
                style={{
                  ...buttonStyle,
                  marginLeft: "10px",
                  background: "#393451",
                }}
              >
                Cancel Edit
              </button>
            )}
          </form>
        </section>

        {message && (
          <p style={{ color: "#c4a5ff", marginTop: "18px" }}>
            {message}
          </p>
        )}

        {/* Manage Jobs */}
        <section style={{ marginTop: "40px" }}>
          <h2>Manage Existing Jobs ({jobs.length})</h2>

          {loading ? (
            <p>Loading jobs...</p>
          ) : jobs.length === 0 ? (
            <p style={{ color: "#aaa6bd" }}>No jobs available.</p>
          ) : (
            jobs.map((job) => (
              <div
                key={job.id}
                style={{
                  background: "#151329",
                  border: "1px solid #302b4c",
                  borderRadius: "13px",
                  padding: "20px",
                  marginTop: "15px",
                }}
              >
                <h3>{job.title}</h3>

                <p style={{ color: "#aaa6bd" }}>
                  {job.company} · {job.location} · {job.job_type}
                </p>

                <p style={{ color: "#c4a5ff", marginTop: "8px" }}>
                  {job.salary}
                </p>

                <button
                  onClick={() => handleEdit(job)}
                  style={buttonStyle}
                >
                  Edit
                </button>

                <button
                  onClick={() => handleDelete(job.id)}
                  style={{
                    ...buttonStyle,
                    background: "#a83d55",
                    marginLeft: "10px",
                  }}
                >
                  Delete
                </button>
              </div>
            ))
          )}
        </section>

        {/* Users Management */}
        <section style={{ marginTop: "45px" }}>
          <h2>Registered Users ({users.length})</h2>

          <p style={{ color: "#aaa6bd" }}>
            View all users registered on HIREVIA.
          </p>

          {usersLoading ? (
            <p>Loading users...</p>
          ) : users.length === 0 ? (
            <p style={{ color: "#aaa6bd" }}>
              No registered users found.
            </p>
          ) : (
            users.map((registeredUser) => (
              <div
                key={registeredUser.id}
                style={{
                  background: "#151329",
                  border: "1px solid #302b4c",
                  borderRadius: "13px",
                  padding: "20px",
                  marginTop: "15px",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: "15px",
                }}
              >
                <div>
                  <h3 style={{ margin: "0 0 8px" }}>
                    {registeredUser.full_name}
                  </h3>

                  <p
                    style={{
                      color: "#aaa6bd",
                      margin: "5px 0",
                      wordBreak: "break-word",
                    }}
                  >
                    {registeredUser.email}
                  </p>

                  <p style={{ color: "#aaa6bd", margin: "5px 0" }}>
                    User ID: #{registeredUser.id}
                  </p>

                  <p style={{ color: "#aaa6bd", margin: "5px 0" }}>
                    Joined:{" "}
                    {registeredUser.created_at
                      ? new Date(
                          registeredUser.created_at
                        ).toLocaleDateString("en-IN")
                      : "Not available"}
                  </p>
                </div>

                <span
                  style={{
                    background:
                      registeredUser.role === "admin"
                        ? "#49336b"
                        : "#183d45",
                    color:
                      registeredUser.role === "admin"
                        ? "#d6b9ff"
                        : "#83e3d5",
                    padding: "8px 14px",
                    borderRadius: "20px",
                    fontSize: "13px",
                    fontWeight: "bold",
                  }}
                >
                  {registeredUser.role}
                </span>
              </div>
            ))
          )}

          <button
            onClick={fetchUsers}
            disabled={usersLoading}
            style={{ ...buttonStyle, marginTop: "20px" }}
          >
            {usersLoading ? "Refreshing..." : "Refresh Users"}
          </button>
        </section>
      </main>
    </div>
  );
}

export default AdminPanel;
