const express = require("express");
const exphbs = require("express-handlebars");
const fs = require("fs");
const path = require("path");
const sessions = require("client-sessions");
const randomstring = require("randomstring");

const app = express();
const HTTP_PORT = 3000;

app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "public")));

app.use(
  sessions({
    cookieName: "session",
    secret: "gallery2_secret_key_123456789",
    duration: 20 * 60 * 1000,
    activeDuration: 5 * 60 * 1000
  })
);

app.engine(
  "hbs",
  exphbs.engine({
    extname: ".hbs",
    defaultLayout: "main"
  })
);
app.set("view engine", "hbs");

function loadUsers() {
  const data = fs.readFileSync(path.join(__dirname, "user.json"), "utf8");
  return JSON.parse(data);
}

function saveUsers(users) {
  fs.writeFileSync(
    path.join(__dirname, "user.json"),
    JSON.stringify(users, null, 2),
    "utf8"
  );
}

function ensureLogin(req, res, next) {
  if (!req.session.user) {
    return res.redirect("/");
  }
  next();
}

function getImageForUser(username) {
  const imageMap = {
    "rodwave@music.com": {
      file: "rodwave.jpg",
      title: "Rod Wave"
    },
    "beatles@music.com": {
      file: "thebeatles.jpg",
      title: "The Beatles"
    },
    "jarule@music.com": {
      file: "jarule.jpg",
      title: "Ja Rule"
    },
    "aaliyah@music.com": {
      file: "aaliyah.jpg",
      title: "Aaliyah"
    },
    "kanye@music.com": {
      file: "kanyewest.jpg",
      title: "Kanye West"
    },
    "anitabaker@music.com": {
      file: "anitabaker.jpg",
      title: "Anita Baker"
    }
  };

  return imageMap[username] || null;
}

app.get("/", (req, res) => {
  if (req.session.user) {
    return res.redirect("/gallery");
  }

  res.render("login", {
    title: "Music Legends Gallery",
    error: null
  });
});

app.post("/login", (req, res) => {
  const username = req.body.username ? req.body.username.trim() : "";
  const password = req.body.password ? req.body.password.trim() : "";

  let users;

  try {
    users = loadUsers();
  } catch (err) {
    return res.render("login", {
      title: "Music Legends Gallery",
      error: "Unable to read user data"
    });
  }

  if (!users[username]) {
    return res.render("login", {
      title: "Music Legends Gallery",
      error: "Not a registered username"
    });
  }

  if (users[username] !== password) {
    return res.render("login", {
      title: "Music Legends Gallery",
      error: "Invalid password"
    });
  }

  req.session.user = {
    username: username,
    token: randomstring.generate(12)
  };

  res.redirect("/gallery");
});

app.get("/register", (req, res) => {
  if (req.session.user) {
    return res.redirect("/gallery");
  }

  res.render("register", {
    title: "Music Legends Gallery",
    error: null,
    success: null
  });
});

app.post("/register", (req, res) => {
  const email = req.body.email ? req.body.email.trim() : "";
  const password = req.body.password ? req.body.password.trim() : "";
  const confirmPassword = req.body.confirmPassword
    ? req.body.confirmPassword.trim()
    : "";

  let users;

  try {
    users = loadUsers();
  } catch (err) {
    return res.render("register", {
      title: "Music Legends Gallery",
      error: "Unable to read user data",
      success: null
    });
  }

  if (email === "" || password === "" || confirmPassword === "") {
    return res.render("register", {
      title: "Music Legends Gallery",
      error: "All fields are required",
      success: null
    });
  }

  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (!emailPattern.test(email)) {
    return res.render("register", {
      title: "Music Legends Gallery",
      error: "Please enter a valid email address",
      success: null
    });
  }

  if (users[email]) {
    return res.render("register", {
      title: "Music Legends Gallery",
      error: "This email is already registered",
      success: null
    });
  }

  if (password !== confirmPassword) {
    return res.render("register", {
      title: "Music Legends Gallery",
      error: "Passwords do not match",
      success: null
    });
  }

  users[email] = password;
  saveUsers(users);

  res.render("register", {
    title: "Music Legends Gallery",
    error: null,
    success: "Account created successfully. You can now log in."
  });
});

app.get("/gallery", ensureLogin, (req, res) => {
  const userImage = getImageForUser(req.session.user.username);

  if (!userImage) {
    return res.render("gallery", {
      title: "Music Legends Gallery",
      username: req.session.user.username,
      noImage: true
    });
  }

  res.render("gallery", {
    title: "Music Legends Gallery",
    username: req.session.user.username,
    artistName: userImage.title,
    imageFile: userImage.file,
    noImage: false
  });
});

app.get("/logout", (req, res) => {
  req.session.reset();
  res.redirect("/");
});

app.listen(HTTP_PORT, () => {
  console.log(`Server running at http://127.0.0.1:${HTTP_PORT}`);
});