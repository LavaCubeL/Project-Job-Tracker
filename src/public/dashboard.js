const state = { applications: [] };

const elements = {
  body: document.querySelector("#applications-body"),
  empty: document.querySelector("#empty-state"),
  filter: document.querySelector("#status-filter"),
  notice: document.querySelector("#notice"),
  refresh: document.querySelector("#refresh-button"),
  scan: document.querySelector("#scan-button")
};

elements.refresh.addEventListener("click", loadDashboard);
elements.scan.addEventListener("click", scanGmail);
elements.filter.addEventListener("change", renderApplications);

loadDashboard();

async function loadDashboard() {
  setBusy(true);
  showNotice("Refreshing your dashboard…");

  try {
    const [applicationsResponse, statsResponse] = await Promise.all([
      fetch("/applications"),
      fetch("/applications/stats")
    ]);

    const applicationsData = await readJson(applicationsResponse);
    const statsData = await readJson(statsResponse);

    state.applications = applicationsData.applications || [];
    renderStats(statsData.statuses || []);
    renderApplications();

    showNotice(
      `Dashboard updated. Showing ${state.applications.length} application${state.applications.length === 1 ? "" : "s"}.`
    );
  } catch (error) {
    showNotice(error.message, true);
  } finally {
    setBusy(false);
  }
}

async function scanGmail() {
  setBusy(true);
  showNotice("Scanning Gmail for new messages…");

  try {
    const response = await fetch("/emails/scan", { method: "POST" });
    const result = await readJson(response);

    await loadDashboard();

    showNotice(
      `Gmail scan complete: ${result.scanned} checked, ${result.created} newly saved.${result.hasMore ? " Run another scan to continue." : ""}`
    );
  } catch (error) {
    showNotice(`${error.message} Check your local .env Gmail settings.`, true);
  } finally {
    setBusy(false);
  }
}

function renderStats(statuses) {
  const counts = Object.fromEntries(
    statuses.map((item) => [item.status, Number(item.count)])
  );

  document.querySelector("#total-count").textContent = Object.values(counts).reduce(
    (sum, count) => sum + count,
    0
  );

  for (const status of ["applied", "interview", "offer", "rejected"]) {
    document.querySelector(`#${status}-count`).textContent = counts[status] || 0;
  }
}

function renderApplications() {
  const selected = elements.filter.value;
  const applications = selected === "all"
    ? state.applications
    : state.applications.filter((application) => application.status === selected);

  elements.body.replaceChildren(...applications.map(applicationRow));
  elements.empty.hidden = applications.length !== 0;
}

function applicationRow(application) {
  const row = document.createElement("tr");

  row.append(
    cell(application.company || "Needs review"),
    cell(application.role || "Needs review"),
    statusCell(application.status),
    cell(formatDate(application.application_date)),
    cell(formatDate(application.last_updated_at))
  );

  return row;
}

function cell(value) {
  const element = document.createElement("td");
  element.textContent = value;

  return element;
}

function statusCell(status = "unknown") {
  const tableCell = document.createElement("td");
  const badge = document.createElement("span");

  badge.className = `status ${status}`;
  badge.textContent = status === "unknown" ? "Needs review" : status;
  tableCell.append(badge);

  return tableCell;
}

function formatDate(value) {
  if (!value) {
    return "—";
  }

  const normalized = /(?:Z|[+-]\d\d:\d\d)$/.test(value)
    ? value
    : `${value}Z`;
  const date = new Date(normalized);

  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(date);
}

function setBusy(busy) {
  elements.refresh.disabled = busy;
  elements.scan.disabled = busy;
}

function showNotice(message, error = false) {
  elements.notice.textContent = message;
  elements.notice.classList.toggle("error", error);
}

async function readJson(response) {
  const body = await response.json();

  if (!response.ok) {
    throw new Error(body.error || `Request failed (${response.status})`);
  }

  return body;
}
