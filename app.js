const express = require("express");
const { engine } = require("express-handlebars");
const path = require("path");
const session = require("express-session");
const cookieParser = require("cookie-parser");

const app = express();
const PORT = process.env.PORT || 3000;

// Strong secret for cookie-parser and express-session
const SECRET = process.env.SESSION_SECRET || "xK9#mP2$vL7@nQ4!wR8%yT1^zU5&aB3*cD6";

// Predefined users (no database)
const users = {
  admin: {
    username: "admin",
    password: "password123",
    fullName: "System Administrator",
    email: "admin@university.edu",
    bio: "Managing the campus network infrastructure.",
  },
  student_dev: {
    username: "student_dev",
    password: "dev_password",
    fullName: "Jane Developer",
    email: "jane.d@student.edu",
    bio: "Full-stack enthusiast and coffee drinker.",
  },
};

// Middleware
app.use(cookieParser(SECRET));
app.use(
  session({
    secret: SECRET,
    resave: false,
    saveUninitialized: false,
    name: "connect.sid",
  })
);
app.use(express.urlencoded({ extended: true }));

// Make theme available to all views (from signed cookie, default: light)
app.use((req, res, next) => {
  const theme = req.signedCookies.theme || "light";
  res.locals.theme = theme;
  next();
});

// Handlebars config
const hbs = engine({
  extname: ".hbs",
  defaultLayout: "main",
  layoutsDir: path.join(__dirname, "views/layouts"),
});

app.engine("hbs", hbs);
app.set("view engine", "hbs");
app.set("views", path.join(__dirname, "views"));
app.use(express.static(path.join(__dirname, "public")));

// Auth middleware: check if user is logged in
function requireAuth(req, res, next) {
  if (req.session && req.session.user) {
    return next();
  }
  res.redirect("/login");
}

// Task A: Login Page (GET /login)
app.get("/login", (req, res) => {
  if (req.session && req.session.user) {
    return res.redirect("/profile");
  }
  res.render("login", { error: req.query.error });
});

// Task A: Login Logic (POST /login)
app.post("/login", (req, res) => {
  const { username, password } = req.body;
  const user = users[username];

  if (user && user.password === password) {
    req.session.user = user;
    return res.redirect("/profile");
  }

  res.redirect("/login?error=Invalid+username+or+password");
});

// Task A: Logout (GET /logout) - destroy session and clear connect.sid
app.get("/logout", (req, res) => {
  req.session.destroy((err) => {
    res.clearCookie("connect.sid", { path: "/" });
    res.redirect("/login");
  });
});

// Task B: Protected Profile (GET /profile)
app.get("/profile", requireAuth, (req, res) => {
  const { fullName, email, bio } = req.session.user;
  const avatarInitials = fullName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
  res.render("profile", { fullName, email, bio, avatarInitials });
});

// Task C: Theme Toggle (GET /toggle-theme)
app.get("/toggle-theme", (req, res) => {
  const currentTheme = req.signedCookies.theme || "light";
  const newTheme = currentTheme === "light" ? "dark" : "light";

  res.cookie("theme", newTheme, {
    httpOnly: true,
    signed: true,
    maxAge: 365 * 24 * 60 * 60 * 1000, // 1 year
  });

  res.redirect(req.headers.referer || "/");
});

app.get("/", (req, res) => {
  if (req.session && req.session.user) {
    return res.redirect("/profile");
  }
  res.redirect("/login");
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
