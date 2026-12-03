
require("dotenv").config();
const { GoogleGenAI } = require("@google/genai");

const express = require("express");
const cors = require("cors");
const pool = require("./db");
const bcrypt = require("bcryptjs");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const pdfjsLib = require("pdfjs-dist/legacy/build/pdf.js");
const jwt = require("jsonwebtoken");

const app = express();
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});
const PORT = 5000;

// Middleware
app.use(
  cors({
    origin: "http://localhost:5173",
    methods: ["GET", "POST", "PUT", "DELETE"],
    credentials: true,
  })
);

app.use(express.json());

// Admin security middleware
const verifyAdmin = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Access denied. Please login first.",
      });
    }

    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (decoded.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Admin access only.",
      });
    }

    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired login session.",
    });
  }
};

// Upload folder
const uploadFolder = path.join(__dirname, "uploads");

if (!fs.existsSync(uploadFolder)) {
  fs.mkdirSync(uploadFolder, { recursive: true });
}

// Multer storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadFolder);
  },
  filename: (req, file, cb) => {
    const uniqueName =
      Date.now() + "-" + Math.round(Math.random() * 1000000) + ".pdf";

    cb(null, uniqueName);
  },
});

// PDF upload settings
const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
  fileFilter: (req, file, cb) => {
    const extension = path.extname(file.originalname).toLowerCase();

    if (
      extension === ".pdf" &&
      file.mimetype === "application/pdf"
    ) {
      cb(null, true);
    } else {
      cb(new Error("Only PDF files are allowed!"));
    }
  },
});

// Home route
app.get("/", (req, res) => {
  res.send("Welcome to HIREVIA Backend!");
});

// Backend status
app.get("/api/status", (req, res) => {
  res.json({
    success: true,
    message: "HIREVIA Backend is working!",
  });
});

// Get all jobs
app.get("/api/jobs", async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT * FROM jobs ORDER BY id ASC"
    );

    res.json({
      success: true,
      jobs: result.rows,
    });
  } catch (error) {
    console.error("Jobs Error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch jobs",
    });
  }
});

// ADMIN: Add a new job
app.post("/api/admin/jobs", verifyAdmin, async (req, res) => {
  try {
    const {
      company,
      title,
      location,
      job_type,
      salary,
      description,
    } = req.body;

    if (
      !company ||
      !title ||
      !location ||
      !job_type ||
      !salary ||
      !description
    ) {
      return res.status(400).json({
        success: false,
        message: "Please fill all job details.",
      });
    }

    const result = await pool.query(
      `INSERT INTO jobs
       (company, title, location, job_type, salary, description)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        company.trim(),
        title.trim(),
        location.trim(),
        job_type.trim(),
        salary,
        description.trim(),
      ]
    );

    res.status(201).json({
      success: true,
      message: "Job added successfully!",
      job: result.rows[0],
    });
  } catch (error) {
    console.error("Admin Add Job Error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to add job.",
    });
  }
});

// ADMIN: Update a job
app.put("/api/admin/jobs/:id", verifyAdmin, async (req, res) => {
  try {
    const jobId = Number(req.params.id);

    if (!Number.isInteger(jobId) || jobId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid job ID.",
      });
    }

    const {
      company,
      title,
      location,
      job_type,
      salary,
      description,
    } = req.body;

    if (
      !company ||
      !title ||
      !location ||
      !job_type ||
      !salary ||
      !description
    ) {
      return res.status(400).json({
        success: false,
        message: "Please fill all job details.",
      });
    }

    const result = await pool.query(
      `UPDATE jobs
       SET company = $1,
           title = $2,
           location = $3,
           job_type = $4,
           salary = $5,
           description = $6
       WHERE id = $7
       RETURNING *`,
      [
        company.trim(),
        title.trim(),
        location.trim(),
        job_type.trim(),
        salary,
        description.trim(),
        jobId,
      ]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Job not found.",
      });
    }

    res.json({
      success: true,
      message: "Job updated successfully!",
      job: result.rows[0],
    });
  } catch (error) {
    console.error("Admin Update Job Error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to update job.",
    });
  }
});

// ADMIN: Delete a job
app.delete("/api/admin/jobs/:id", verifyAdmin, async (req, res) => {
  try {
    const jobId = Number(req.params.id);

    if (!Number.isInteger(jobId) || jobId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid job ID.",
      });
    }

    const result = await pool.query(
      "DELETE FROM jobs WHERE id = $1 RETURNING id",
      [jobId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Job not found.",
      });
    }

    res.json({
      success: true,
      message: "Job deleted successfully!",
    });
  } catch (error) {
    console.error("Admin Delete Job Error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to delete job.",
    });
  }
});

// ADMIN: Get all registered users
app.get("/api/admin/users", verifyAdmin, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, full_name, email, role, created_at
       FROM users
       ORDER BY id DESC`
    );

    res.json({
      success: true,
      totalUsers: result.rows.length,
      users: result.rows,
    });
  } catch (error) {
    console.error("Admin Users Error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch users.",
    });
  }
});

// Signup
app.post("/api/signup", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "All fields are required",
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 8 characters",
      });
    }

    const cleanName = name.trim();
    const cleanEmail = email.toLowerCase().trim();

    const existingUser = await pool.query(
      "SELECT id FROM users WHERE email = $1",
      [cleanEmail]
    );

    if (existingUser.rows.length > 0) {
      return res.status(409).json({
        success: false,
        message: "Email already registered",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const result = await pool.query(
      `INSERT INTO users (full_name, email, password_hash, role)
       VALUES ($1, $2, $3, $4)
       RETURNING id, full_name, email, role, created_at`,
      [cleanName, cleanEmail, hashedPassword, "job_seeker"]
    );

    res.status(201).json({
      success: true,
      message: "Account created successfully!",
      user: result.rows[0],
    });
  } catch (error) {
    console.error("Signup Error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to create account",
    });
  }
});

// Login
app.post("/api/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required",
      });
    }

    const cleanEmail = email.toLowerCase().trim();

    const result = await pool.query(
      `SELECT id, full_name, email, password_hash, role
       FROM users
       WHERE email = $1`,
      [cleanEmail]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    const user = result.rows[0];

    const passwordMatch = await bcrypt.compare(
      password,
      user.password_hash
    );

    if (!passwordMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    const token = jwt.sign(
      {
        id: user.id,
        email: user.email,
        role: user.role,
      },
      process.env.JWT_SECRET,
      { expiresIn: "8h" }
    );

    res.json({
      success: true,
      message: "Login successful!",
      token: token,
      user: {
        id: user.id,
        name: user.full_name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error("Login Error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to login",
    });
  }
});

// Apply for a job
app.post("/api/apply", async (req, res) => {
  try {
    const { user_id, job_id } = req.body;

    if (!user_id || !job_id) {
      return res.status(400).json({
        success: false,
        message: "User ID and Job ID are required",
      });
    }

    const result = await pool.query(
      `INSERT INTO applications (user_id, job_id)
       VALUES ($1, $2)
       ON CONFLICT (user_id, job_id) DO NOTHING
       RETURNING *`,
      [user_id, job_id]
    );

    if (result.rows.length === 0) {
      return res.status(409).json({
        success: false,
        message: "You have already applied for this job",
      });
    }

    res.status(201).json({
      success: true,
      message: "Application submitted successfully!",
      application: result.rows[0],
    });
  } catch (error) {
    console.error("Apply Job Error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to submit application",
    });
  }
});

// Get user applications
app.get("/api/applications/:userId", async (req, res) => {
  try {
    const userId = Number(req.params.userId);

    if (!Number.isInteger(userId) || userId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID",
      });
    }

    const result = await pool.query(
      `SELECT a.*, j.*
       FROM applications a
       JOIN jobs j ON a.job_id = j.id
       WHERE a.user_id = $1
       ORDER BY a.applied_at DESC`,
      [userId]
    );

    res.json({
      success: true,
      applications: result.rows,
    });
  } catch (error) {
    console.error("Applications Error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch applications",
    });
  }
});

// Upload resume
app.post("/api/upload-resume", (req, res) => {
  upload.single("resume")(req, res, async (error) => {
    if (error) {
      return res.status(400).json({
        success: false,
        message: error.message || "Resume upload failed",
      });
    }

    try {
      const userId = Number(req.body.user_id);

      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: "Please select a PDF resume",
        });
      }

      if (!Number.isInteger(userId) || userId <= 0) {
        fs.unlinkSync(req.file.path);

        return res.status(400).json({
          success: false,
          message: "Valid user ID is required",
        });
      }

      const user = await pool.query(
        "SELECT id FROM users WHERE id = $1",
        [userId]
      );

      if (user.rows.length === 0) {
        fs.unlinkSync(req.file.path);

        return res.status(404).json({
          success: false,
          message: "User not found",
        });
      }

      const result = await pool.query(
        `INSERT INTO resumes (user_id, file_name, file_path)
         VALUES ($1, $2, $3)
         RETURNING id, user_id, file_name, file_path, uploaded_at`,
        [
          userId,
          req.file.originalname,
          req.file.filename,
        ]
      );

      res.status(201).json({
        success: true,
        message: "Resume uploaded successfully!",
        resume: result.rows[0],
      });
    } catch (dbError) {
      console.error("Resume Upload Error:", dbError);

      if (req.file && fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }

      res.status(500).json({
        success: false,
        message: "Unable to save resume",
      });
    }
  });
});

// Get latest uploaded resume
app.get("/api/resume/:userId", async (req, res) => {
  try {
    const userId = Number(req.params.userId);

    if (!Number.isInteger(userId) || userId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID",
      });
    }

    const result = await pool.query(
      `SELECT id, user_id, file_name, uploaded_at
       FROM resumes
       WHERE user_id = $1
       ORDER BY uploaded_at DESC
       LIMIT 1`,
      [userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "No resume uploaded yet",
      });
    }

    res.json({
      success: true,
      resume: result.rows[0],
    });
  } catch (error) {
    console.error("Get Resume Error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch resume",
    });
  }
});

// AI Resume Analyzer - Gemini AI
app.get("/api/analyze-resume/:userId", async (req, res) => {
  let pdfDocument;

  try {
    const userId = Number(req.params.userId);

    if (!Number.isInteger(userId) || userId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID",
      });
    }

    const result = await pool.query(
      `SELECT file_name, file_path
       FROM resumes
       WHERE user_id = $1
       ORDER BY uploaded_at DESC
       LIMIT 1`,
      [userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Please upload your resume first",
      });
    }

    const resume = result.rows[0];

    const resumePath = path.join(
      uploadFolder,
      path.basename(resume.file_path)
    );

    if (!fs.existsSync(resumePath)) {
      return res.status(404).json({
        success: false,
        message: "Resume PDF file not found",
      });
    }

    // Extract text from PDF
    const pdfBuffer = fs.readFileSync(resumePath);

    const loadingTask = pdfjsLib.getDocument({
      data: new Uint8Array(pdfBuffer),
    });

    pdfDocument = await loadingTask.promise;

    let resumeText = "";

    for (
      let pageNumber = 1;
      pageNumber <= pdfDocument.numPages;
      pageNumber++
    ) {
      const page = await pdfDocument.getPage(pageNumber);
      const content = await page.getTextContent();

      resumeText +=
        content.items.map((item) => item.str || "").join(" ") + " ";
    }

    if (!resumeText.trim()) {
      return res.status(400).json({
        success: false,
        message: "No readable text found in this PDF",
      });
    }

    // Send resume text to Gemini AI
    const prompt = `
You are a professional resume reviewer.

Analyze the following resume carefully.

Give an honest and useful review based only on the resume.

Return ONLY valid JSON in this exact format:

{
  "score": 75,
  "summary": "Short overall resume review",
  "skillsFound": ["HTML", "CSS"],
  "strengths": ["Strength 1", "Strength 2"],
  "missingSkills": ["Skill 1", "Skill 2"],
  "suggestions": ["Suggestion 1", "Suggestion 2"]
}

Rules:
- Score must be between 0 and 100.
- Do not invent qualifications or experience.
- Keep suggestions practical and beginner-friendly.
- If information is missing, mention it honestly.
- Do not include Markdown or text outside JSON.

RESUME:
${resumeText.substring(0, 12000)}
`;

    const aiResponse = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: prompt,
    });

    const responseText = aiResponse.text;

    if (!responseText) {
      throw new Error("Gemini returned an empty response");
    }

    const cleanedResponse = responseText
      .replace(/```json/gi, "")
      .replace(/```/g, "")
      .trim();

    const analysis = JSON.parse(cleanedResponse);

    res.json({
      success: true,
      message: "Resume analyzed successfully by Gemini AI!",
      analysis: {
        fileName: resume.file_name,
        score: analysis.score,
        summary: analysis.summary,
        skillsFound: analysis.skillsFound || [],
        totalSkills: (analysis.skillsFound || []).length,
        strengths: analysis.strengths || [],
        missingSkills: analysis.missingSkills || [],
        suggestions: analysis.suggestions || [],
        textPreview: resumeText.substring(0, 1000),
      },
    });

  } catch (error) {
    console.error("Gemini Resume Analysis Error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to analyze resume with AI",
      error: error.message,
    });

  } finally {
    if (pdfDocument) {
      await pdfDocument.destroy();
    }
  }
});


// Database test
app.get("/api/db-test", async (req, res) => {
  try {
    await pool.query("SELECT NOW()");

    res.json({
      success: true,
      message: "Database connected successfully!",
    });
  } catch (error) {
    console.error("Database Error:", error);

    res.status(500).json({
      success: false,
      message: "Database connection failed",
    });
  }
});

// ======================================
// USER PROFILE: Get saved profile
// ======================================
app.get("/api/profile/:userId", async (req, res) => {
  try {
    const userId = Number(req.params.userId);

    if (!Number.isInteger(userId) || userId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID",
      });
    }

    await pool.query(`
      CREATE TABLE IF NOT EXISTS user_profiles (
        user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
        phone TEXT DEFAULT '',
        location TEXT DEFAULT '',
        education TEXT DEFAULT '',
        skills TEXT DEFAULT '',
        about TEXT DEFAULT ''
      )
    `);

    const result = await pool.query(
      `SELECT
         u.id,
         u.full_name AS name,
         u.email,
         COALESCE(p.phone, '') AS phone,
         COALESCE(p.location, '') AS location,
         COALESCE(p.education, '') AS education,
         COALESCE(p.skills, '') AS skills,
         COALESCE(p.about, '') AS about
       FROM users u
       LEFT JOIN user_profiles p ON u.id = p.user_id
       WHERE u.id = $1`,
      [userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    res.json({
      success: true,
      profile: result.rows[0],
    });
  } catch (error) {
    console.error("Get Profile Error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to load profile",
    });
  }
});

// ======================================
// USER PROFILE: Update saved profile
// ======================================
app.put("/api/profile/:userId", async (req, res) => {
  try {
    const userId = Number(req.params.userId);
    const { name, email, phone, location, education, skills, about } = req.body;

    if (!Number.isInteger(userId) || userId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID",
      });
    }

    if (!name?.trim() || !email?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Name and email are required",
      });
    }

    await pool.query(`
      CREATE TABLE IF NOT EXISTS user_profiles (
        user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
        phone TEXT DEFAULT '',
        location TEXT DEFAULT '',
        education TEXT DEFAULT '',
        skills TEXT DEFAULT '',
        about TEXT DEFAULT ''
      )
    `);

    const userResult = await pool.query(
      `UPDATE users
       SET full_name = $1, email = $2
       WHERE id = $3
       RETURNING id`,
      [name.trim(), email.trim().toLowerCase(), userId]
    );

    if (userResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    await pool.query(
      `INSERT INTO user_profiles
       (user_id, phone, location, education, skills, about)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (user_id)
       DO UPDATE SET
         phone = EXCLUDED.phone,
         location = EXCLUDED.location,
         education = EXCLUDED.education,
         skills = EXCLUDED.skills,
         about = EXCLUDED.about`,
      [
        userId,
        phone || "",
        location || "",
        education || "",
        skills || "",
        about || "",
      ]
    );

    const result = await pool.query(
      `SELECT
         u.id,
         u.full_name AS name,
         u.email,
         p.phone,
         p.location,
         p.education,
         p.skills,
         p.about
       FROM users u
       JOIN user_profiles p ON u.id = p.user_id
       WHERE u.id = $1`,
      [userId]
    );

    res.json({
      success: true,
      message: "Profile updated successfully!",
      profile: result.rows[0],
    });
  } catch (error) {
    console.error("Update Profile Error:", error);

    res.status(500).json({
      success: false,
      message: error.code === "23505"
        ? "This email is already registered with another account."
        : "Unable to update profile",
    });
  }
});

// Handle unknown routes with JSON
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "API route not found",
  });
});

// General error handler
app.use((error, req, res, next) => {
  console.error("Server Error:", error);

  res.status(500).json({
    success: false,
    message: "Something went wrong on the server",
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`HIREVIA server running at http://localhost:${PORT}`);
});
