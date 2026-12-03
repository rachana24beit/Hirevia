
import { useState, useEffect } from "react";
import "./App.css";
import Login from "./Login";
import Signup from "./Signup";
import Profile from "./Profile";
import AdminPanel from "./AdminPanel";

const API_URL = "http://localhost:5000";

const jobColors = ["cyan", "purple", "pink", "green", "orange", "pink"];

const categories = [
  { icon: "⌘", name: "Technology", count: "2,840 open roles" },
  { icon: "✎", name: "UI/UX Design", count: "960 open roles" },
  { icon: "◈", name: "Marketing", count: "1,120 open roles" },
  { icon: "▥", name: "Data & Analytics", count: "780 open roles" },
  { icon: "▤", name: "Finance", count: "650 open roles" },
  { icon: "↗", name: "Business", count: "890 open roles" },
];

const formatJob = (job, index) => {
  const company = job.company || job.company_name || job.employer || "Company";
  const title = job.title || job.job_title || job.position || "Job Opportunity";
  const location = job.location || job.job_location || "Location not specified";
  const type = job.job_type || job.employment_type || job.type || "Full time";
  const mode = job.work_mode || job.mode ||
    (location.toLowerCase().includes("remote") ? "Remote" : "Not specified");
  const salary = job.salary || job.salary_range || job.salary_package || "Salary not specified";

  return {
    id: job.id ?? index + 1,
    company,
    initial: company.charAt(0).toUpperCase(),
    title,
    location,
    type,
    mode,
    salary,
    color: jobColors[index % jobColors.length],
  };
};

function App() {
  const [search, setSearch] = useState("");
  const [location, setLocation] = useState("");
  const [saved, setSaved] = useState([]);
  const [showAssistant, setShowAssistant] = useState(false);
  const [showLogin, setShowLogin] = useState(false);
  const [showSignup, setShowSignup] = useState(false);

  // Restore logged-in user after page refresh
  const [loggedInUser, setLoggedInUser] = useState(() => {
    const savedUser = localStorage.getItem("hireviaUser");

    if (savedUser) {
      try {
        return JSON.parse(savedUser);
      } catch {
        localStorage.removeItem("hireviaUser");
      }
    }

    return null;
  });

  const [showDashboard, setShowDashboard] = useState(() => Boolean(loggedInUser));
  const [showProfile, setShowProfile] = useState(false);
  const [showAdminPanel, setShowAdminPanel] = useState(false);
  const [profileData, setProfileData] = useState({});

  const [jobs, setJobs] = useState([]);
  const [loadingJobs, setLoadingJobs] = useState(true);
  const [jobsError, setJobsError] = useState("");
  const [applyingJobId, setApplyingJobId] = useState(null);

  const [applications, setApplications] = useState([]);
  const [loadingApplications, setLoadingApplications] = useState(false);

  const [resumeFile, setResumeFile] = useState(null);
  const [uploadingResume, setUploadingResume] = useState(false);
  const [resumeMessage, setResumeMessage] = useState("");

  const [analyzingResume, setAnalyzingResume] = useState(false);
  const [resumeAnalysis, setResumeAnalysis] = useState(null);
  const [analysisError, setAnalysisError] = useState("");

  // Load jobs from database
  useEffect(() => {
    const fetchJobs = async () => {
      try {
        const response = await fetch(`${API_URL}/api/jobs`);

        if (!response.ok) {
          throw new Error("Unable to connect to the jobs API.");
        }

        const data = await response.json();

        if (!data.success || !Array.isArray(data.jobs)) {
          throw new Error("Invalid jobs data received.");
        }

        setJobs(data.jobs.map((job, index) => formatJob(job, index)));
        setJobsError("");
      } catch (error) {
        console.error("HIREVIA Jobs Error:", error);
        setJobsError(
          "Unable to load jobs. Please make sure the backend server is running."
        );
      } finally {
        setLoadingJobs(false);
      }
    };

    fetchJobs();
  }, []);

  // Load applications for logged-in user
  const fetchApplications = async (userId) => {
    if (!userId) {
      setApplications([]);
      return;
    }

    try {
      setLoadingApplications(true);

      const response = await fetch(
        `${API_URL}/api/applications/${userId}`
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load applications");
      }

      setApplications(data.applications || []);
    } catch (error) {
      console.error("Applications Error:", error);
    } finally {
      setLoadingApplications(false);
    }
  };

  useEffect(() => {
    if (loggedInUser?.id) {
      fetchApplications(loggedInUser.id);
    } else {
      setApplications([]);
    }
  }, [loggedInUser]);

  const filteredJobs = jobs.filter((job) => {
    const matchesSearch =
      job.title.toLowerCase().includes(search.toLowerCase()) ||
      job.company.toLowerCase().includes(search.toLowerCase());

    const matchesLocation = job.location
      .toLowerCase()
      .includes(location.toLowerCase());

    return matchesSearch && matchesLocation;
  });

  const toggleSave = (id) => {
    setSaved((previous) =>
      previous.includes(id)
        ? previous.filter((item) => item !== id)
        : [...previous, id]
    );
  };

  // Apply for a job
  const handleApply = async (job) => {
    if (!loggedInUser) {
      alert("Please login first to apply for jobs!");
      setShowLogin(true);
      return;
    }

    try {
      setApplyingJobId(job.id);

      const response = await fetch(`${API_URL}/api/apply`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          user_id: loggedInUser.id,
          job_id: job.id,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to apply for this job");
      }

      alert("Application submitted successfully! 🎉");

      await fetchApplications(loggedInUser.id);
    } catch (error) {
      alert(error.message);
    } finally {
      setApplyingJobId(null);
    }
  };

  // Upload resume PDF
  const handleResumeUpload = async () => {
    if (!loggedInUser?.id) {
      alert("Please login first to upload your resume.");
      return;
    }

    if (!resumeFile) {
      setResumeMessage("Please choose a PDF resume first.");
      return;
    }

    if (
      !resumeFile.name.toLowerCase().endsWith(".pdf") ||
      resumeFile.size > 5 * 1024 * 1024
    ) {
      setResumeMessage("Please select a PDF file of 5 MB or less.");
      return;
    }

    try {
      setUploadingResume(true);
      setResumeMessage("Uploading your resume...");

      const formData = new FormData();
      formData.append("resume", resumeFile);
      formData.append("user_id", String(loggedInUser.id));

      const response = await fetch(`${API_URL}/api/upload-resume`, {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Resume upload failed.");
      }

      setResumeMessage("Resume uploaded successfully! 🎉");
      setResumeFile(null);
      setResumeAnalysis(null);
      setAnalysisError("");

      const fileInput = document.getElementById("hirevia-resume-input");
      if (fileInput) fileInput.value = "";
    } catch (error) {
      console.error("Resume Upload Error:", error);
      setResumeMessage(error.message || "Unable to upload resume.");
    } finally {
      setUploadingResume(false);
    }
  };

  // Analyze uploaded resume
  const handleAnalyzeResume = async () => {
    if (!loggedInUser?.id) {
      setAnalysisError("Please login first.");
      return;
    }

    try {
      setAnalyzingResume(true);
      setAnalysisError("");
      setResumeAnalysis(null);

      const response = await fetch(
        `${API_URL}/api/analyze-resume/${loggedInUser.id}`
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Resume analysis failed.");
      }

      setResumeAnalysis(data.analysis);
    } catch (error) {
      console.error("Resume Analysis Error:", error);
      setAnalysisError(error.message || "Unable to analyze resume.");
    } finally {
      setAnalyzingResume(false);
    }
  };

  // Signup page
  if (showSignup) {
    return (
      <Signup
        onBack={() => {
          setShowSignup(false);
          setShowLogin(true);
        }}
      />
    );
  }

  // Login page
  if (showLogin) {
    return (
      <Login
        onBack={() => setShowLogin(false)}
        onSignup={() => {
          setShowLogin(false);
          setShowSignup(true);
        }}
        onLoginSuccess={(user) => {
          localStorage.setItem("hireviaUser", JSON.stringify(user));
          setLoggedInUser(user);
          setShowLogin(false);
          setShowSignup(false);
          setShowDashboard(true);
        }}
      />
    );
  }

  // Admin Panel
  if (loggedInUser && showAdminPanel && loggedInUser.role === "admin") {
    return (
      <AdminPanel
        user={loggedInUser}
        onBack={() => setShowAdminPanel(false)}
      />
    );
  }

  // Profile page
  if (loggedInUser && showProfile) {
    return (
      <Profile
        user={{ ...loggedInUser, ...profileData }}
        onBack={() => {
          setShowProfile(false);
          setShowDashboard(true);
        }}
        onSave={(updatedProfile) => setProfileData(updatedProfile)}
      />
    );
  }

  // Dashboard
  if (loggedInUser && showDashboard) {
    const savedJobs = jobs.filter((job) => saved.includes(job.id));

    return (
      <div
        style={{
          minHeight: "100vh",
          background: "#090817",
          color: "#ffffff",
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
            gap: "20px",
            borderBottom: "1px solid #29263d",
            paddingBottom: "22px",
          }}
        >
          <img
            src="/hirevia-logo.png"
            alt="HIREVIA"
            style={{ width: "165px", objectFit: "contain" }}
          />

          <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
            {loggedInUser.role === "admin" && (
              <button
                onClick={() => setShowAdminPanel(true)}
                style={{
                  padding: "11px 22px",
                  borderRadius: "10px",
                  border: "none",
                  background: "linear-gradient(90deg, #8967ff, #bd69ff)",
                  color: "#ffffff",
                  cursor: "pointer",
                  fontSize: "14px",
                  fontWeight: "bold",
                }}
              >
                ⚙️ Admin Panel
              </button>
            )}

            <button
              onClick={() => {
                // Clear saved login when user logs out
                localStorage.removeItem("hireviaUser");

                setLoggedInUser(null);
                setShowDashboard(false);
                setShowProfile(false);
                setShowAdminPanel(false);
                setProfileData({});
                setSaved([]);
                setApplications([]);
                setResumeFile(null);
                setResumeMessage("");
                setResumeAnalysis(null);
                setAnalysisError("");
              }}
              style={{
                padding: "11px 22px",
                borderRadius: "10px",
                border: "1px solid #8b70ff",
                background: "transparent",
                color: "#ffffff",
                cursor: "pointer",
                fontSize: "14px",
              }}
            >
              Logout ↗
            </button>
          </div>
        </header>

        <main style={{ maxWidth: "1100px", margin: "55px auto" }}>
          <p style={{ color: "#a58bff", marginBottom: "12px" }}>
            YOUR PERSONAL SPACE
          </p>

          <h1 style={{ fontSize: "clamp(30px, 5vw, 48px)", marginBottom: "12px" }}>
            Welcome back, {loggedInUser.name}! ✨
          </h1>

          <p style={{ color: "#aaa6bd", fontSize: "16px" }}>
            Your next career opportunity starts here.
          </p>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
              gap: "20px",
              marginTop: "40px",
            }}
          >
            <div style={dashboardCard}>
              <span style={dashboardLabel}>ACCOUNT NAME</span>
              <h2 style={dashboardValue}>{loggedInUser.name}</h2>
            </div>

            <div style={dashboardCard}>
              <span style={dashboardLabel}>SAVED JOBS</span>
              <h2 style={dashboardValue}>{saved.length}</h2>
            </div>

            <div style={dashboardCard}>
              <span style={dashboardLabel}>AVAILABLE JOBS</span>
              <h2 style={dashboardValue}>{jobs.length}</h2>
            </div>

            <div style={dashboardCard}>
              <span style={dashboardLabel}>MY APPLICATIONS</span>
              <h2 style={dashboardValue}>{applications.length}</h2>
            </div>
          </div>

          {/* Profile */}
          <section style={{ marginTop: "45px" }}>
            <h2 style={{ fontSize: "25px", marginBottom: "12px" }}>
              Your Profile
            </h2>

            <div style={dashboardCard}>
              <p style={{ color: "#aaa6bd", marginBottom: "12px" }}>
                Full Name
              </p>
              <p style={{ marginBottom: "20px" }}>
                {profileData.name || loggedInUser.name}
              </p>

              <p style={{ color: "#aaa6bd", marginBottom: "12px" }}>
                Email Address
              </p>
              <p>{profileData.email || loggedInUser.email}</p>

              <button
                onClick={() => {
                  setShowDashboard(false);
                  setShowProfile(true);
                }}
                style={dashboardSmallButton}
              >
                Edit My Profile →
              </button>
            </div>
          </section>

          {/* Resume Upload */}
          <section style={{ marginTop: "45px" }}>
            <h2 style={{ fontSize: "25px", marginBottom: "20px" }}>
              Resume Upload 📄
            </h2>

            <div style={dashboardCard}>
              <p style={{ color: "#aaa6bd", marginBottom: "18px" }}>
                Upload your latest resume in PDF format. Maximum size: 5 MB.
              </p>

              <input
                id="hirevia-resume-input"
                type="file"
                accept=".pdf,application/pdf"
                onChange={(event) => {
                  setResumeFile(event.target.files?.[0] || null);
                  setResumeMessage("");
                  setResumeAnalysis(null);
                  setAnalysisError("");
                }}
                style={{
                  display: "block",
                  width: "100%",
                  maxWidth: "420px",
                  padding: "14px",
                  border: "1px dashed #8068d8",
                  borderRadius: "10px",
                  background: "#100e21",
                  color: "white",
                  marginBottom: "16px",
                }}
              />

              {resumeFile && (
                <p style={{ color: "#c4a5ff", marginBottom: "14px" }}>
                  Selected: {resumeFile.name}
                </p>
              )}

              <button
                onClick={handleResumeUpload}
                disabled={uploadingResume}
                style={{
                  padding: "12px 20px",
                  border: "none",
                  borderRadius: "10px",
                  background: "linear-gradient(90deg, #8967ff, #bd69ff)",
                  color: "white",
                  fontWeight: "bold",
                  cursor: uploadingResume ? "not-allowed" : "pointer",
                  opacity: uploadingResume ? 0.7 : 1,
                }}
              >
                {uploadingResume ? "Uploading..." : "Upload Resume ↑"}
              </button>

              {resumeMessage && (
                <p style={{ color: "#c4a5ff", marginTop: "15px" }}>
                  {resumeMessage}
                </p>
              )}
            </div>
          </section>

          {/* AI Resume Analyzer */}
          <section style={{ marginTop: "35px" }}>
            <h2 style={{ fontSize: "25px", marginBottom: "20px" }}>
              AI Resume Analyzer ✨
            </h2>

            <div style={dashboardCard}>
              <p style={{ color: "#aaa6bd", marginBottom: "18px" }}>
                Analyze your uploaded resume and discover your skills and areas
                for improvement.
              </p>

              <button
                onClick={handleAnalyzeResume}
                disabled={analyzingResume}
                style={{
                  padding: "12px 22px",
                  border: "none",
                  borderRadius: "10px",
                  background: "linear-gradient(90deg, #8967ff, #bd69ff)",
                  color: "white",
                  fontWeight: "bold",
                  cursor: analyzingResume ? "not-allowed" : "pointer",
                  opacity: analyzingResume ? 0.7 : 1,
                }}
              >
                {analyzingResume ? "Analyzing Resume..." : "Analyze My Resume ✨"}
              </button>

              {analysisError && (
                <p style={{ color: "#ff8585", marginTop: "15px" }}>
                  {analysisError}
                </p>
              )}

              {resumeAnalysis && (
                <div style={{ marginTop: "25px" }}>
                  <h3 style={{ color: "#c4a5ff", marginBottom: "12px" }}>
                    Analysis Results
                  </h3>

                  <p style={{ color: "#aaa6bd", marginBottom: "15px" }}>
                    Resume: {resumeAnalysis.fileName}
                  </p>

                  <h3 style={{ marginBottom: "12px" }}>
                    Skills Found: {resumeAnalysis.totalSkills}
                  </h3>

                  {(resumeAnalysis.skillsFound || []).length > 0 ? (
                    <div
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        gap: "10px",
                        marginBottom: "25px",
                      }}
                    >
                      {(resumeAnalysis.skillsFound || []).map((skill) => (
                        <span
                          key={skill}
                          style={{
                            padding: "8px 14px",
                            borderRadius: "20px",
                            background: "#292044",
                            color: "#d7c7ff",
                            border: "1px solid #8068d8",
                          }}
                        >
                          ✓ {skill}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p style={{ color: "#aaa6bd", marginBottom: "20px" }}>
                      No matching skills found. Try uploading a resume with
                      clearly listed skills.
                    </p>
                  )}

                  <h3 style={{ marginBottom: "12px" }}>
                    Improvement Suggestions 💡
                  </h3>

                  {(Array.isArray(resumeAnalysis?.suggestions) ? resumeAnalysis.suggestions : []).map((suggestion, index) => (
                    <p
                      key={index}
                      style={{
                        color: "#aaa6bd",
                        marginBottom: "12px",
                        lineHeight: "1.6",
                      }}
                    >
                      {index + 1}. {suggestion}
                    </p>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* My Applications */}
          <section style={{ marginTop: "45px" }}>
            <h2 style={{ fontSize: "25px", marginBottom: "20px" }}>
              My Applications 📋
            </h2>

            {loadingApplications ? (
              <div style={dashboardCard}>
                <p style={{ color: "#aaa6bd" }}>
                  Loading your applications...
                </p>
              </div>
            ) : applications.length > 0 ? (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
                  gap: "18px",
                }}
              >
                {applications.map((application, index) => (
                  <div
                    key={application.application_id || application.job_id || index}
                    style={dashboardCard}
                  >
                    <h3 style={{ marginBottom: "10px" }}>
                      {application.title ||
                        application.job_title ||
                        "Job Opportunity"}
                    </h3>

                    <p style={{ color: "#aaa6bd" }}>
                      {application.company ||
                        application.company_name ||
                        "Company"}
                    </p>

                    <p style={{ marginTop: "15px" }}>
                      Application Status:{" "}
                      <strong style={{ color: "#c4a5ff" }}>
                        {application.status || "Applied"}
                      </strong>
                    </p>

                    <p
                      style={{
                        color: "#aaa6bd",
                        fontSize: "13px",
                        marginTop: "10px",
                      }}
                    >
                      Applied on:{" "}
                      {application.applied_at
                        ? new Date(application.applied_at).toLocaleDateString("en-IN")
                        : "Date unavailable"}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <div style={dashboardCard}>
                <p style={{ color: "#aaa6bd" }}>
                  You haven't applied for any jobs yet.
                </p>
              </div>
            )}
          </section>

          {/* Saved Jobs */}
          <section style={{ marginTop: "45px" }}>
            <h2 style={{ fontSize: "25px", marginBottom: "20px" }}>
              Your Saved Jobs ❤️
            </h2>

            {savedJobs.length > 0 ? (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
                  gap: "18px",
                }}
              >
                {savedJobs.map((job) => (
                  <div key={job.id} style={dashboardCard}>
                    <h3 style={{ marginBottom: "8px" }}>{job.title}</h3>
                    <p style={{ color: "#aaa6bd" }}>{job.company}</p>
                    <p style={{ color: "#aaa6bd", marginTop: "8px" }}>
                      {job.location}
                    </p>

                    <button
                      onClick={() => toggleSave(job.id)}
                      style={dashboardSmallButton}
                    >
                      Remove from saved
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div style={dashboardCard}>
                <p style={{ color: "#aaa6bd" }}>
                  You haven't saved any jobs yet.
                </p>
              </div>
            )}
          </section>

          <button
            onClick={() => setShowDashboard(false)}
            style={{
              marginTop: "35px",
              padding: "14px 25px",
              border: "none",
              borderRadius: "10px",
              background: "linear-gradient(90deg, #8967ff, #bd69ff)",
              color: "white",
              fontWeight: "bold",
              cursor: "pointer",
            }}
          >
            Explore Jobs →
          </button>
        </main>
      </div>
    );
  }

  // Homepage
  return (
    <div className="site-wrapper">
      <header className="navbar">
        <a href="#home" className="brand-logo">
          <img src="/hirevia-logo.png" alt="HIREVIA" />
        </a>

        <nav className="nav-links">
          <a href="#home">Home</a>
          <a href="#jobs">Explore Jobs</a>
          <a href="#companies">Companies</a>
          <a href="#resources">Career Resources</a>

          <button
            className="ai-nav"
            onClick={() => setShowAssistant(!showAssistant)}
          >
            <span className="live-dot"></span>
            AI Career Assistant
          </button>
        </nav>

        <div className="nav-actions">
          <a
            href="#login"
            onClick={(e) => {
              e.preventDefault();
              setShowLogin(true);
            }}
          >
            Login
          </a>

          <a
            className="primary-btn"
            href="#signup"
            onClick={(e) => {
              e.preventDefault();
              setShowSignup(true);
            }}
          >
            Get Started
          </a>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="hero-section" id="home">
          <div className="hero-content">
            <div className="announcement">
              <span>New</span> Meet your AI Career Assistant
            </div>

            <h1>
              Your Next Big
              <br />
              <span>Career Move</span>
              <br />
              Starts Here.
            </h1>

            <p className="hero-description">
              Discover opportunities that match your skills, ambition
              and potential with intelligent AI-powered career matching.
            </p>

            <form
              className="search-box"
              onSubmit={(e) => {
                e.preventDefault();
                document.getElementById("jobs").scrollIntoView({
                  behavior: "smooth",
                });
              }}
            >
              <label>
                <span>⌕</span>
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Job title or skill"
                />
              </label>

              <label>
                <span>⌖</span>
                <input
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Location"
                />
              </label>

              <button type="submit">
                Search Jobs <span>→</span>
              </button>
            </form>

            <div className="popular-searches">
              <span>Popular</span>

              {["Product Designer", "Data Analyst", "Software Engineer", "Remote"].map(
                (item) => (
                  <button
                    key={item}
                    onClick={() => setSearch(item === "Remote" ? "" : item)}
                  >
                    {item}
                  </button>
                )
              )}
            </div>
          </div>

          {/* Hero visual */}
          <div className="hero-visual">
            <div className="orbit orbit-one"></div>
            <div className="orbit orbit-two"></div>
            <div className="orbit orbit-three"></div>

            <div className="glow-circle">
              <span>H</span>
            </div>

            <div className="floating-card match-card">
              <div className="mini-company">
                <span className="company-symbol cyan">L</span>
                <div>
                  <strong>Product Designer</strong>
                  <small>Lumen Labs</small>
                </div>
              </div>

              <div className="match-label">
                <span>Match score</span>
                <strong>96%</strong>
              </div>

              <div className="progress-track">
                <div></div>
              </div>
            </div>

            <div className="floating-card growth-card">
              <small>Offers this month</small>
              <strong>+248%</strong>
              <span>career growth</span>
            </div>

            <div className="floating-card invite-card">
              <span className="company-symbol purple">AK</span>
              <div>
                <strong>Interview invited</strong>
                <small>Kestrel Health · Tomorrow</small>
              </div>
            </div>

            <div className="ai-status">
              <span className="live-dot"></span>
              AI is matching 3 new roles
            </div>
          </div>
        </section>

        {/* Stats */}
        <section className="stats-section">
          <div>
            <strong>10,000+</strong>
            <span>Active Jobs</span>
          </div>

          <div>
            <strong>5,000+</strong>
            <span>Companies</span>
          </div>

          <div>
            <strong>20,000+</strong>
            <span>Job Seekers</span>
          </div>

          <div>
            <strong className="gradient-text">95%</strong>
            <span>Career Match Rate</span>
          </div>
        </section>

        {/* Featured jobs */}
        <section className="content-section" id="jobs">
          <div className="section-heading">
            <div>
              <span className="eyebrow">FEATURED JOBS</span>
              <h2>Roles worth your attention</h2>
              <p>
                Discover opportunities selected to move your career forward.
              </p>
            </div>

            <a href="#jobs" className="outline-btn">
              View all jobs ↗
            </a>
          </div>

          <div className="job-grid">
            {loadingJobs ? (
              <p>Loading jobs from HIREVIA database...</p>
            ) : jobsError ? (
              <p className="no-results">{jobsError}</p>
            ) : filteredJobs.length > 0 ? (
              filteredJobs.map((job) => (
                <article className="job-card" key={job.id}>
                  <div className="job-top">
                    <span className={`company-symbol ${job.color}`}>
                      {job.initial}
                    </span>

                    <div className="job-company">
                      <h3>{job.title}</h3>
                      <span>{job.company}</span>
                    </div>

                    <button
                      className={`save-btn ${
                        saved.includes(job.id) ? "is-saved" : ""
                      }`}
                      onClick={() => toggleSave(job.id)}
                      aria-label="Save job"
                      title="Save job"
                    >
                      {saved.includes(job.id) ? "♥" : "♡"}
                    </button>
                  </div>

                  <p className="job-location">⌖ {job.location}</p>

                  <div className="job-tags">
                    <span>{job.type}</span>
                    <span>{job.mode}</span>
                  </div>

                  <div className="job-bottom">
                    <strong>{job.salary}</strong>

                    <button
                      onClick={() => handleApply(job)}
                      disabled={applyingJobId === job.id}
                    >
                      {applyingJobId === job.id ? "Applying..." : "Apply now ↗"}
                    </button>
                  </div>
                </article>
              ))
            ) : (
              <p className="no-results">
                No matching jobs found. Try another search.
              </p>
            )}
          </div>
        </section>

        {/* Categories */}
        <section className="content-section categories-section" id="companies">
          <div className="section-heading">
            <div>
              <span className="eyebrow">EXPLORE CATEGORIES</span>
              <h2>Find the field that fits you</h2>
              <p>
                Explore roles across industries and discover your next opportunity.
              </p>
            </div>
          </div>

          <div className="category-grid">
            {categories.map((category) => (
              <button
                className="category-card"
                key={category.name}
                onClick={() => {
                  setSearch(
                    category.name === "Technology" ? "Developer" : category.name
                  );

                  document.getElementById("jobs").scrollIntoView({
                    behavior: "smooth",
                  });
                }}
              >
                <span className="category-icon">{category.icon}</span>
                <strong>{category.name}</strong>
                <small>{category.count}</small>
                <span className="category-arrow">↗</span>
              </button>
            ))}
          </div>
        </section>

        {/* AI assistant banner */}
        <section className="assistant-banner" id="resources">
          <div>
            <span className="eyebrow">YOUR CAREER, REIMAGINED</span>
            <h2>Not sure what's next?</h2>
            <p>
              Let your AI career companion help you discover the right direction.
            </p>

            <button
              className="primary-btn"
              onClick={() => setShowAssistant(!showAssistant)}
            >
              Meet your AI Assistant ↗
            </button>
          </div>

          <div className="assistant-art">✦</div>
        </section>
      </main>

      {/* AI Assistant popup */}
      {showAssistant && (
        <div className="assistant-panel">
          <div className="assistant-panel-head">
            <div>
              <span className="live-dot"></span>
              HIREVIA AI Assistant
            </div>

            <button onClick={() => setShowAssistant(false)}>×</button>
          </div>

          <p>
            Hi! I'm your career companion. I'm here to help you explore
            career paths, prepare for interviews and find opportunities.
          </p>

          <div className="assistant-suggestions">
            <button
              onClick={() =>
                alert("Interview preparation feature coming soon!")
              }
            >
              Prepare for an interview
            </button>

            <button
              onClick={() =>
                alert("Career suggestions feature coming soon!")
              }
            >
              Explore career options
            </button>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="footer">
        <a href="#home" className="brand-logo">
          <img src="/hirevia-logo.png" alt="HIREVIA" />
        </a>

        <p>Find your direction. Build your future.</p>

        <div>
          <a href="#home">Home</a>
          <a href="#jobs">Explore Jobs</a>
          <a href="#resources">Career Resources</a>
        </div>

        <small>© 2026 HIREVIA. All rights reserved.</small>
      </footer>
    </div>
  );
}

const dashboardCard = {
  background: "#151329",
  border: "1px solid #302b4c",
  borderRadius: "16px",
  padding: "24px",
};

const dashboardLabel = {
  color: "#aaa6bd",
  fontSize: "12px",
  letterSpacing: "1px",
};

const dashboardValue = {
  fontSize: "25px",
  marginTop: "12px",
  overflowWrap: "anywhere",
};

const dashboardSmallButton = {
  marginTop: "18px",
  padding: "9px 13px",
  border: "1px solid #8b70ff",
  borderRadius: "8px",
  background: "transparent",
  color: "white",
  cursor: "pointer",
};

export default App;
