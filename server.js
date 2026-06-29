const express = require('express');
const session = require('express-session');
const bodyParser = require('body-parser');
const path = require('path');
// SECURITY:
// crypto module is used to generate a
// random CSRF token for every user session.
const crypto = require("crypto");

const app = express();
app.use(bodyParser.urlencoded({ extended: true }));

app.use(session({
  secret: 'bank-secret',
  resave: false,
  saveUninitialized: true,
cookie: {
  httpOnly: true,

  // SECURITY:
  // Prevent browser from sending cookies
  // during cross-site requests.
  sameSite: "strict"
}
}));
app.set('view engine', 'ejs');
app.use(express.static(path.join(__dirname, 'public')));

let users = {
  admin: {
    password: 'admin123',
    balance: 20000,
    email: 'admin@bank.com'
  }
};

function isAuthenticated(req, res, next) {
  if (req.session.user) {
    next();
  } else {
    res.redirect('/');
  }
}
app.get('/', (req, res) => {
  res.render('login');
});

app.post('/login', (req, res) => {
  const { username, password } = req.body;

  if (
    users[username] &&
    users[username].password === password
  ) {
    req.session.user = username;

// SECURITY:
// Generate a unique CSRF token for this session.
// Every sensitive form must include this token.
req.session.csrfToken =
    crypto.randomBytes(32).toString("hex");

res.redirect("/dashboard");
  } else {
    res.send('Invalid credentials');
  }
});
app.get('/dashboard', isAuthenticated, (req, res) => {
  const user = users[req.session.user];

  res.render('dashboard', {
    username: req.session.user,
    balance: user.balance
  });
});

// =======================================
// SECURITY MIDDLEWARE
// Validate CSRF Token
// =======================================

function validateCSRF(req, res, next) {

    const token = req.body._csrf;

    if (!token || token !== req.session.csrfToken) {

        return res.status(403).send(`
            <h1>403 Forbidden</h1>
            <h2>Invalid CSRF Token</h2>
        `);

    }

    next();

}
// =======================================
// SECURITY
// Validate Request Origin
// =======================================

function validateOrigin(req, res, next) {

    const origin = req.headers.origin;

    if (origin && origin !== "https://secure-bank-app-y5mi.onrender.com") {

        return res.status(403).send(`
            <h1>403 Forbidden</h1>
            <h2>Invalid Request Origin</h2>
        `);

    }

    next();

}

app.get('/transfer', isAuthenticated, (req, res) => {
 res.render("transfer", {

    csrfToken: req.session.csrfToken

});//validation
});
// new code
app.post(
    "/transfer",

    isAuthenticated,

    validateOrigin,

    validateCSRF,

    (req,res)=>{
  const { to, amount } = req.body;

  users[req.session.user].balance -= Number(amount);

  console.log('Money transferred');
  console.log('To:', to);
  console.log('Amount:', amount);

  res.send(`
    <h1>Transfer Successful</h1>
    <p>Sent $${amount} to ${to}</p>
    <a href="/dashboard">Back</a>
  `);
});
app.get('/profile', isAuthenticated, (req, res) => {
  const user = users[req.session.user];

 res.render("profile", {

    email:user.email,

    csrfToken:req.session.csrfToken

});
});

app.post(

"/profile/update",

isAuthenticated,

validateOrigin,

validateCSRF,

(req,res)=> {
  users[req.session.user].email = req.body.email;

  res.send(`
    <h1>Email Updated</h1>
    <p>New Email: ${req.body.email}</p>
    <a href="/dashboard">Back</a>
  `);
});
app.listen(3000, () => {
  console.log('Bank app running on https://secure-bank-app-y5mi.onrender.com');
});
