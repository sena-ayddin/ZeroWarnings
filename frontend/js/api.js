
const API_BASE_URL = "http://localhost:3000/api";

function getAuthToken() {
  return localStorage.getItem("token");
}

function getAuthHeaders() {
  const token = getAuthToken();
  const headers = {
    "Content-Type": "application/json"
  };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  return headers;
}

function handleUnauthorized(status) {
  if (status === 401) {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    if (!window.location.pathname.endsWith("login.html")) {
      window.location.href = "login.html";
    }
  }
}

async function loginAPI(email, password) {
  const response = await fetch(`${API_BASE_URL}/auth/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ email, password })
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || data.error?.message || "Login failed. Please check your credentials.");
  }

  if (data.token) {
    localStorage.setItem("token", data.token);
  }
  if (data.user) {
    localStorage.setItem("user", JSON.stringify(data.user));
  }
  return data;
}

function logoutAPI() {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  window.location.href = "login.html";
}

async function createTicketAPI(ticketData) {
  const response = await fetch(`${API_BASE_URL}/tickets`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify(ticketData)
  });

  handleUnauthorized(response.status);
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || data.error?.message || "Failed to create support ticket.");
  }
  return data;
}

async function getTicketsAPI() {
  const response = await fetch(`${API_BASE_URL}/tickets`, {
    method: "GET",
    headers: getAuthHeaders()
  });

  handleUnauthorized(response.status);
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || data.error?.message || "Failed to fetch tickets.");
  }
  return data.tickets || data.data || [];
}

async function updateTicketStatusAPI(ticketId, status) {
  const response = await fetch(`${API_BASE_URL}/tickets/${ticketId}/status`, {
    method: "PATCH",
    headers: getAuthHeaders(),
    body: JSON.stringify({ status })
  });

  handleUnauthorized(response.status);
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || data.error?.message || "Failed to update ticket status.");
  }
  return data;
}

async function getKPIAPI() {
  const response = await fetch(`${API_BASE_URL}/kpi`, {
    method: "GET",
    headers: getAuthHeaders()
  });

  handleUnauthorized(response.status);
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || data.error?.message || "Failed to fetch KPI metrics.");
  }
  return data.kpi || data.data || data;
}

async function getFeedbackResultsAPI() {
  const response = await fetch(`${API_BASE_URL}/feedback`, {
    method: "GET",
    headers: getAuthHeaders()
  });

  handleUnauthorized(response.status);
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || data.error?.message || "Failed to fetch feedback results.");
  }
  return data;
}

async function getSlaAlertsAPI() {
  const response = await fetch(`${API_BASE_URL}/sla/alerts`, {
    method: "GET",
    headers: getAuthHeaders()
  });

  handleUnauthorized(response.status);
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || data.error?.message || "Failed to fetch SLA alerts.");
  }
  return data.alerts || data.tickets || data.data || (Array.isArray(data) ? data : []);
}

async function createChangeRequestAPI(crData) {
  const response = await fetch(`${API_BASE_URL}/change-requests`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify(crData)
  });

  handleUnauthorized(response.status);
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || data.error?.message || "Failed to submit change request.");
  }
  return data;
}

async function getChangeRequestsAPI() {
  const response = await fetch(`${API_BASE_URL}/change-requests`, {
    method: "GET",
    headers: getAuthHeaders()
  });

  handleUnauthorized(response.status);
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || data.error?.message || "Failed to fetch change requests.");
  }
  return data.changeRequests || data.change_requests || data.requests || data.data || (Array.isArray(data) ? data : []);
}

async function decideChangeRequestAPI(id, decision) {
  const statusVal = decision === "approve" ? "Approved" : "Rejected";
  let response = await fetch(`${API_BASE_URL}/change-requests/${id}/status`, {
    method: "PATCH",
    headers: getAuthHeaders(),
    body: JSON.stringify({ status: statusVal })
  });

  if (response.status === 404) {
    response = await fetch(`${API_BASE_URL}/change-requests/${id}/${decision}`, {
      method: "PATCH",
      headers: getAuthHeaders()
    });
  }

  handleUnauthorized(response.status);
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || data.error?.message || `Failed to ${decision} change request.`);
  }
  return data;
}

async function submitFeedbackAPI(ticketNumber, feedbackData) {
  const response = await fetch(`${API_BASE_URL}/tickets/${ticketNumber}/feedback`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify(feedbackData)
  });

  handleUnauthorized(response.status);
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || data.error?.message || "Failed to submit survey feedback.");
  }
  return data;
}
