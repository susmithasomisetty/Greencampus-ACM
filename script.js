
let users = JSON.parse(localStorage.getItem("gc_users") || "[]");
let issues = JSON.parse(localStorage.getItem("gc_issues") || "[]");
let currentUser = JSON.parse(sessionStorage.getItem("gc_user") || "null");
let isRegister = false;

const $ = id => document.getElementById(id);

function saveData() {
  localStorage.setItem("gc_users", JSON.stringify(users));
  localStorage.setItem("gc_issues", JSON.stringify(issues));
}

function setAuthMode(register) {
  isRegister = register;
  $("authTitle").textContent = register ? "Create Account" : "Welcome Back";
  $("authButton").textContent = register ? "Register" : "Login";
  $("nameField").classList.toggle("hidden", !register);
  $("roleField").classList.toggle("hidden", !register);
  $("switchText").innerHTML = register
    ? 'Already have an account? <a href="#" id="switchAuth">Login</a>'
    : 'Don\'t have an account? <a href="#" id="switchAuth">Register</a>';
  $("authMessage").textContent = "";
}

document.addEventListener("click", event => {
  if (event.target.id === "switchAuth") {
    event.preventDefault();
    setAuthMode(!isRegister);
  }
});

function showAuth() {
  $("authSection").classList.remove("hidden");
  $("appSection").classList.add("hidden");
  document.body.classList.add("login-screen");
}

function showApp() {
  $("authSection").classList.add("hidden");
  $("appSection").classList.remove("hidden");
  document.body.classList.remove("login-screen");
  $("welcomeUser").textContent =
    `Welcome, ${currentUser.name} (${currentUser.role})`;
  showPage("dashboard");
}

$("authForm").addEventListener("submit", event => {
  event.preventDefault();

  const email = $("email").value.trim().toLowerCase();
  const password = $("password").value;
  const name = $("name").value.trim();

  if (isRegister) {
    if (!name) {
      $("authMessage").textContent = "Please enter your name.";
      return;
    }

    if (users.some(user => user.email === email)) {
      $("authMessage").textContent = "Email already registered.";
      return;
    }

    users.push({
      name,
      email,
      password,
      role: $("role").value
    });

    saveData();
    $("authForm").reset();
    setAuthMode(false);
    $("authMessage").textContent = "Registration successful. Please log in.";
    return;
  }

  const user = users.find(
    item => item.email === email && item.password === password
  );

  if (!user) {
    $("authMessage").textContent = "Invalid email or password.";
    return;
  }

  currentUser = {
    name: user.name,
    email: user.email,
    role: user.role
  };

  sessionStorage.setItem("gc_user", JSON.stringify(currentUser));

alert("Login successful! Welcome, " + currentUser.name);

showApp();
});

function logout() {
  currentUser = null;
  sessionStorage.removeItem("gc_user");
  showAuth();
}

function showPage(pageId) {
  document.querySelectorAll(".page").forEach(page =>
    page.classList.add("hidden")
  );

  $(pageId).classList.remove("hidden");

  if (pageId === "dashboard") renderDashboard();
  if (pageId === "issues") renderIssues();
}

$("issueForm").addEventListener("submit", event => {
  event.preventDefault();

  issues.unshift({
    id: Date.now(),
    title: $("issueTitle").value.trim(),
    category: $("category").value,
    location: $("location").value.trim(),
    description: $("description").value.trim(),
    reporter: currentUser.email,
    reporterName: currentUser.name,
    status: "Pending",
    date: new Date().toLocaleString()
  });

  saveData();
  $("issueForm").reset();
  $("reportMessage").textContent = "Report submitted successfully!";
  renderDashboard();
});

function renderDashboard() {
  $("totalCount").textContent = issues.length;
  $("pendingCount").textContent =
    issues.filter(i => i.status === "Pending").length;
  $("progressCount").textContent =
    issues.filter(i => i.status === "In Progress").length;
  $("resolvedCount").textContent =
    issues.filter(i => i.status === "Resolved").length;

  const categories = [
    "Water Leakage", "Electricity Wastage",
    "Waste Management", "Green Space Maintenance",
    "Other Environmental Issue"
  ];

  $("categoryStats").innerHTML = categories.map(category => {
    const count = issues.filter(i => i.category === category).length;
    const percent = issues.length ? count / issues.length * 100 : 0;
    return `<p><strong>${category}</strong> — ${count}
      <div class="bar"><span style="width:${percent}%"></span></div>
    </p>`;
  }).join("");
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;",
    '"': "&quot;", "'": "&#39;"
  })[char]);
}

function renderIssues() {
  const search = $("searchInput").value.toLowerCase();
  const category = $("filterCategory").value;
  const status = $("filterStatus").value;

  const visible = issues.filter(issue => {
    const matchesSearch =
      issue.title.toLowerCase().includes(search) ||
      issue.location.toLowerCase().includes(search);

    const matchesCategory = !category || issue.category === category;
    const matchesStatus = !status || issue.status === status;
    const matchesUser =
      currentUser.role === "admin" || issue.reporter === currentUser.email;

    return matchesSearch && matchesCategory && matchesStatus && matchesUser;
  });

  if (!visible.length) {
    $("issueList").innerHTML = "<p>No matching reports found.</p>";
    return;
  }

  $("issueList").innerHTML = visible.map(issue => `
    <div class="issue-card">
      <h3>${escapeHTML(issue.title)}</h3>
      <p><strong>Category:</strong> ${escapeHTML(issue.category)}</p>
      <p><strong>Location:</strong> ${escapeHTML(issue.location)}</p>
      <p><strong>Description:</strong> ${escapeHTML(issue.description)}</p>
      <p><strong>Reported by:</strong> ${escapeHTML(issue.reporterName)}</p>
      <p><strong>Date:</strong> ${escapeHTML(issue.date)}</p>
      <span class="status ${issue.status.replace(" ", "-")}">${issue.status}</span>
      ${currentUser.role === "admin" ? `
        <div class="admin-controls">
          <select id="status-${issue.id}">
            ${["Pending", "In Progress", "Resolved"].map(s =>
              `<option ${issue.status === s ? "selected" : ""}>${s}</option>`
            ).join("")}
          </select>
          <button onclick="updateStatus(${issue.id})">Update Status</button>
        </div>` : ""}
    </div>
  `).join("");
}

function updateStatus(id) {
  if (!currentUser || currentUser.role !== "admin") return;

  const issue = issues.find(item => item.id === id);

  if (!issue) return;

  const newStatus = $("status-" + id).value;

  issue.status = newStatus;

  saveData();
  renderIssues();
  renderDashboard();

  alert("Issue status updated to: " + newStatus);
}

["searchInput", "filterCategory", "filterStatus"].forEach(id => {
  $(id).addEventListener("input", renderIssues);
  $(id).addEventListener("change", renderIssues);
});

if (currentUser && users.some(u => u.email === currentUser.email)) {
  const user = users.find(u => u.email === currentUser.email);
  currentUser = { name: user.name, email: user.email, role: user.role };
  showApp();
} else {
  currentUser = null;
  sessionStorage.removeItem("gc_user");
  showAuth();
}
