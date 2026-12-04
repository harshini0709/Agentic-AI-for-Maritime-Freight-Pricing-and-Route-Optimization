
import { useState } from "react";
import "./login.css";

function Login({ onLogin }) {

  const [activeTab, setActiveTab] = useState("register");

  // Registration fields
  const [name, setName] = useState("");
  const [registerEmail, setRegisterEmail] = useState("");
  const [registerPassword, setRegisterPassword] = useState("");
  const [role, setRole] = useState("Customer");

  // Login fields
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  // Password visibility
  const [showPassword, setShowPassword] = useState(false);

  // Messages
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("");

  // Register new user
  const handleRegister = (e) => {
    e.preventDefault();

    setMessage("");
    setMessageType("");

    const users = JSON.parse(
      localStorage.getItem("maritimeUsers") || "[]"
    );

    // Check existing email
    const existingUser = users.find(
      (user) =>
        user.email.toLowerCase() === registerEmail.trim().toLowerCase()
    );

    if (existingUser) {
      setMessage("This email is already registered. Please login.");
      setMessageType("error");
      return;
    }

    // Create new account
    const newUser = {
      name: name.trim(),
      email: registerEmail.trim().toLowerCase(),
      password: registerPassword,
      role: role
    };

    users.push(newUser);

    localStorage.setItem(
      "maritimeUsers",
      JSON.stringify(users)
    );

    setMessage("Account created successfully! Please login.");
    setMessageType("success");

    // Clear registration fields
    setName("");
    setRegisterEmail("");
    setRegisterPassword("");
    setShowPassword(false);

    // Switch to login tab
    setActiveTab("login");
  };

  // Login existing user
  const handleLogin = (e) => {
    e.preventDefault();

    setMessage("");
    setMessageType("");

    const users = JSON.parse(
      localStorage.getItem("maritimeUsers") || "[]"
    );

    const foundUser = users.find(
      (user) =>
        user.email === loginEmail.trim().toLowerCase() &&
        user.password === loginPassword
    );

    if (!foundUser) {
      setMessage("Invalid email or password. Please try again.");
      setMessageType("error");
      return;
    }

    // Convert old Broker accounts to Admin
    const normalizedRole =
      foundUser.role === "Broker" ||
      foundUser.role === "Freight Broker"
        ? "Admin"
        : foundUser.role;

    // Update old role in localStorage
    if (normalizedRole !== foundUser.role) {
      const updatedUsers = users.map((user) =>
        user.email === foundUser.email
          ? { ...user, role: "Admin" }
          : user
      );

      localStorage.setItem(
        "maritimeUsers",
        JSON.stringify(updatedUsers)
      );
    }

    // Clear login fields
    setLoginEmail("");
    setLoginPassword("");

    // Enter dashboard
    onLogin({
      name: foundUser.name,
      email: foundUser.email,
      role: normalizedRole
    });
  };

  // Switch between tabs
  const switchTab = (tab) => {
    setActiveTab(tab);
    setMessage("");
    setMessageType("");
    setShowPassword(false);

    setName("");
    setRegisterEmail("");
    setRegisterPassword("");

    setLoginEmail("");
    setLoginPassword("");
  };

  return (
    <div className="auth-page">

      {/* Left branding section */}
    
<div className="auth-brand">

  <div className="brand-content">

    <div className="brand-logo">⚓</div>

    <p className="brand-tagline">
      SMART FREIGHT. SMARTER TRADE.
    </p>

    <h1>
      MARITIME
      <br />
      INTELLIGENCE
    </h1>

    <div className="brand-line"></div>

    <h2>
      Navigate smarter.
      <br />
      Ship better.
    </h2>

    <p className="brand-description">
      Bringing intelligent route optimization and
      freight pricing together to simplify global
      maritime logistics.
    </p>

    <div className="brand-features">

      <div className="brand-feature">
        <span>01</span>
        <p>Intelligent Route Optimization</p>
      </div>

      <div className="brand-feature">
        <span>02</span>
        <p>AI-Powered Freight Pricing</p>
      </div>

      <div className="brand-feature">
        <span>03</span>
        <p>Smart Quotation Management</p>
      </div>

    </div>

  </div>

</div>

      {/* Right authentication section */}
      <div className="auth-panel">

        <div className="auth-card">

          {/* Tabs */}
          <div className="auth-tabs">

            <button
              type="button"
              className={
                activeTab === "register" ? "active-tab" : ""
              }
              onClick={() => switchTab("register")}
            >
              Register
            </button>

            <button
              type="button"
              className={
                activeTab === "login" ? "active-tab" : ""
              }
              onClick={() => switchTab("login")}
            >
              Login
            </button>

          </div>

          {/* Registration form */}
          {activeTab === "register" && (

            <>
              <h2>Create your account</h2>

              <p className="auth-description">
                Register to access your maritime workspace.
              </p>

              <form
                onSubmit={handleRegister}
                autoComplete="off"
              >

                <label>Full Name</label>

                <input
                  type="text"
                  placeholder="Enter your full name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="off"
                  required
                />

                <label>Email Address</label>

                <input
                  type="email"
                  placeholder="name@company.com"
                  value={registerEmail}
                  onChange={(e) =>
                    setRegisterEmail(e.target.value)
                  }
                  autoComplete="off"
                  required
                />

                <label>Password</label>

                <div className="auth-password">

                  <input
                    type={showPassword ? "text" : "password"}
                    placeholder="Create a password"
                    value={registerPassword}
                    onChange={(e) =>
                      setRegisterPassword(e.target.value)
                    }
                    autoComplete="new-password"
                    minLength="6"
                    required
                  />

                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() =>
                      setShowPassword(!showPassword)
                    }
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>

                </div>

                <label>Account Type</label>

                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                >
                  <option value="Customer">
                    Shipper / Customer
                  </option>

                  <option value="Admin">
                    Admin
                  </option>
                </select>

                <button
                  type="submit"
                  className="auth-submit"
                >
                  Create Account
                </button>

              </form>
            </>
          )}

          {/* Login form */}
          {activeTab === "login" && (

            <>
              <h2>Welcome back</h2>

              <p className="auth-description">
                Sign in to access your maritime workspace.
              </p>

              <form
                onSubmit={handleLogin}
                autoComplete="off"
              >

                <label>Email Address</label>

                <input
                  type="email"
                  name="login-email"
                  placeholder="Enter your registered email"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  autoComplete="off"
                  required
                />

                <label>Password</label>

                <div className="auth-password">

                  <input
                      type={showPassword ? "text" : "password"}
                      name="password"
                      placeholder="Enter your password"
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      autoComplete="current-password"
                      required
                    />

                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() =>
                      setShowPassword(!showPassword)
                    }
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>

                </div>

                <button
                  type="submit"
                  className="auth-submit"
                >
                  Sign In
                </button>

              </form>
            </>
          )}

          {/* Success and error messages */}
          {message && (
            <div
              className={
                messageType === "success"
                  ? "auth-success"
                  : "auth-error"
              }
            >
              {message}
            </div>
          )}

          {/* Switch account option */}
          <p className="auth-switch">

            {activeTab === "register" ? (
              <>
                Already registered?{" "}
                <button
                  type="button"
                  onClick={() => switchTab("login")}
                >
                  Sign in
                </button>
              </>
            ) : (
              <>
                Don't have an account?{" "}
                <button
                  type="button"
                  onClick={() => switchTab("register")}
                >
                  Register
                </button>
              </>
            )}

          </p>

          <p className="auth-footer">
            Secure Maritime Freight Management
          </p>

        </div>

      </div>

    </div>
  );
}

export default Login;
