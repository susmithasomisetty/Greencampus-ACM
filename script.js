
const $ = id => document.getElementById(id);

let users = JSON.parse(localStorage.getItem("gc_users") || "[]");
let issues = JSON.parse(localStorage.getItem("gc_issues") || "[]");
let currentUser = JSON.parse(sessionStorage.getItem("gc_user") || "null");
let isRegister = false;

function saveData() {
  localStorage.setItem("gc_users", JSON.stringify(users));
  localStorage.setItem("gc_issues", JSON.stringify(issues));
}

function showAuth() {
  $("authSection").classList.remove("hidden");
  $("appSection").classList.add("hidden");
}

function showApp() {
  $("authSection").classList.add("hidden");
  $("appSection").classList.remove("hidden");
  $("welcomeUser").textContent =
    "Welcome, " + currentUser.name + " (" + currentUser.role + ")";
  showPage("dashboard");
  renderDashboard();
  renderIssues();
}

$("switchAuth").addEventListener("click", function(event) {
  event.preventDefault();
  isRegister = !isRegister;

  $("authTitle").textContent = isRegister ? "Create Account" : "Welcome Back";
  $("authButton").textContent = isRegister ? "Register" : "Login";
  $("nameField").classList.toggle("hidden", !isRegister);
  $("roleField").classList.toggle("hidden", !isRegister);
  $("switchText").innerHTML = isRegister
    ? 'Already have an account? <a href="#" id="switchAuth">Login</a>'
    : 'Don\'t have an account? <a href="#" id="switchAuth">Register</a>';

  $("authMessage").textContent = "";
  $("authForm").reset();

  $("switchAuth").addEventListener("click", arguments.callee);
});

$("authForm").addEventListener("submit", function(event) {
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
      $("authMessage").textContent = "This email is already registered.";
      return;
    }

    const user = {
      name,
      email,
      password,
      role: $("role").value
    };

    users.push(user);
    saveData();
    $("authMessage").textContent = "Registration successful! Please log in.";
    isRegister = false;
    $("authTitle").textContent = "Welcome Back";
    $("authButton").textContent = "Login";
    $("nameField").classList.add("hidden");
    $("roleField").classList.add("hidden");
    $("switchText").innerHTML =
      'Don\'t have an account? <a href="#" id="switchAuth">Register</a>';
    $("switchAuth").addEventListener("click", function(e) {
      e.preventDefault();
      isRegister = true;
      $("authTitle").textContent = "Create Account";
      $("authButton").textContent = "Register";
      $("nameField").classList.remove("hidden");
      $("roleField").classList.remove("hidden");
      $("switchText").innerHTML =
        'Already have an account? <a href="#" id="switchAuth">Login</a>';
    });
    $("authForm").reset();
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
  $("authMessage").textContent = "";
  showApp();
});

function logout() {
  currentUser = null;
  sessionStorage.removeItem("gc_user");
  showAuth();
}

function showPage(pageId) {
  document.querySelectorAll(".page").forEach(page => {
    page.classList.add("hidden");
  });

  $(pageId).classList.remove("hidden");

  if (pageId === "dashboard") renderDashboard();
  if (pageId === "issues") renderIssues();
}

$("issueForm").addEventListener("submit", function(event) {
  event.preventDefault();

  const issue = {
    id: Date.now(),
    title: $("issueTitle").value.trim(),
    category: $("category").value,
    location: $("location").value.trim(),
    description: $("description").value.trim(),
    reporter: currentUser.email,
    reporterName: currentUser.name,
    status: "Pending",
    date: new Date().toLocaleString()
  };

  issues.unshift(issue);
  saveData();
  $("issueForm").reset();
  $("reportMessage").textContent = "Your report has been submitted successfully!";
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
    "Water Leakage",
    "Electricity Wastage",
    "Waste Management",
    "Green Space Maintenance",
    "Other Environmental Issue"
  ];

  $("categoryStats").innerHTML = categories.map(category => {
    const count = issues.filter(i => i.category === category).length;
    const percent = issues.length ? (count / issues.length) * 100 : 0;

    return `
      <p><strong>${category}</strong> — ${count}
        <div class="bar"><span style="width:${percent}%"></span></div>
      </p>`;
  }).join("");
}

function renderIssues() {
  const search = $("searchInput").value.toLowerCase();
  const category = $("filterCategory").value;
  const status = $("filterStatus").value;

  const visibleIssues = issues.filter(issue => {
    const matchesSearch =
      issue.title.toLowerCase().includes(search) ||
      issue.location.toLowerCase().includes(search);

    const matchesCategory = !category || issue.category === category;
    const matchesStatus = !status || issue.status === status;
    const matchesRole =
      currentUser.role === "admin" || issue.reporter === currentUser.email;

    return matchesSearch && matchesCategory && matchesStatus && matchesRole;
  });

  if (!visibleIssues.length) {
    $("issueList").innerHTML = "<p>No matching reports found.</p>";
    return;
  }

  $("issueList").innerHTML = visibleIssues.map(issue => `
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
            <option ${issue.status === "Pending" ? "selected" : ""}>Pending</option>
            <option ${issue.status === "In Progress" ? "selected" : ""}>In Progress</option>
            <option ${issue.status === "Resolved" ? "selected" : ""}>Resolved</option>
          </select>
          <button onclick="updateStatus(${issue.id})">Update Status</button>
        </div>` : ""}
    </div>
  `).join("");
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

function updateStatus(id) {
  const issue = issues.find(item => item.id === id);
  if (!issue || currentUser.role !== "admin") return;

  issue.status = $("status-" + id).value;
  saveData();
  renderIssues();
  renderDashboard();
}

["searchInput", "filterCategory", "filterStatus"].forEach(id => {
  $(id).addEventListener("input", renderIssues);
  $(id).addEventListener("change", renderIssues);
});

if (currentUser) {
  const savedUser = users.find(user => user.email === currentUser.email);
  if (savedUser) {
    currentUser = {
      name: savedUser.name,
      email: savedUser.email,
      role: savedUser.role
    };
    showApp();
  } else {
    currentUser = null;
    sessionStorage.removeItem("gc_user");
    showAuth();
  }
} else {
  showAuth();
}
