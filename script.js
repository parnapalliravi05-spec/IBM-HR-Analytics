
// ==========================================
// IBM HR ANALYTICS - DATA VISUALIZATION
// ==========================================

let employeeData = [];
let charts = {};

const requiredColumns = [
    "Age",
    "Attrition",
    "Department",
    "Gender",
    "JobRole",
    "MonthlyIncome",
    "JobSatisfaction"
];

// ==========================================
// LOAD IBM HR CSV DATASET
// ==========================================

async function loadDataset() {
    try {
        const response = await fetch("employee_attrition.csv");

        if (!response.ok) {
            throw new Error("Dataset not found");
        }

        const csvText = await response.text();

        Papa.parse(csvText, {
            header: true,
            skipEmptyLines: true,
            dynamicTyping: true,

            complete: function(results) {
                employeeData = results.data.filter(row =>
                    row.Age !== undefined &&
                    row.Department &&
                    row.Attrition
                );

                validateDataset();
            },

            error: function(error) {
                showError("CSV parsing failed: " + error.message);
            }
        });

    } catch (error) {
        document.getElementById("connectionStatus").textContent =
            "Dataset not uploaded";

        console.error(error);
        showError("Please upload the IBM HR CSV dataset.");
    }
}

// ==========================================
// VALIDATE DATASET
// ==========================================

function validateDataset() {
    if (!employeeData.length) {
        showError("The CSV file contains no valid employee records.");
        return;
    }

    const missing = requiredColumns.filter(
        column => !(column in employeeData[0])
    );

    if (missing.length) {
        showError("Missing required CSV columns: " + missing.join(", "));
        return;
    }

    document.getElementById("connectionStatus").textContent =
        "IBM HR dataset connected";

    updateDepartmentFilter();
    updateDashboard();
}

// ==========================================
// DEPARTMENT FILTER
// ==========================================

function updateDepartmentFilter() {
    const filter = document.getElementById("departmentFilter");
    const selected = filter.value;

    const departments = [
        ...new Set(employeeData.map(row => row.Department))
    ].sort();

    filter.innerHTML = '<option value="All">All Departments</option>';

    departments.forEach(department => {
        const option = document.createElement("option");
        option.value = department;
        option.textContent = department;
        filter.appendChild(option);
    });

    if (departments.includes(selected)) {
        filter.value = selected;
    }
}

// ==========================================
// FILTER EMPLOYEES
// ==========================================

function getFilteredData() {
    const department =
        document.getElementById("departmentFilter").value;

    if (department === "All") {
        return employeeData;
    }

    return employeeData.filter(
        employee => employee.Department === department
    );
}

// ==========================================
// UPDATE DASHBOARD
// ==========================================

function updateDashboard() {
    const data = getFilteredData();

    if (!data.length) return;

    const total = data.length;

    const left = data.filter(
        employee => employee.Attrition === "Yes"
    ).length;

    const active = total - left;

    const attritionRate = (left / total) * 100;

    const averageAge =
        data.reduce((sum, employee) => sum + Number(employee.Age || 0), 0) / total;

    const averageIncome =
        data.reduce((sum, employee) =>
            sum + Number(employee.MonthlyIncome || 0), 0) / total;

    document.getElementById("totalEmployees").textContent =
        total.toLocaleString();

    document.getElementById("activeEmployees").textContent =
        active.toLocaleString();

    document.getElementById("employeesLeft").textContent =
        left.toLocaleString();

    document.getElementById("attritionRate").textContent =
        attritionRate.toFixed(2) + "%";

    document.getElementById("averageAge").textContent =
        averageAge.toFixed(1) + " years";

    document.getElementById("averageIncome").textContent =
        "₹" + Math.round(averageIncome).toLocaleString("en-IN");

    createDepartmentChart(data);
    createAttritionChart(active, left);
    createGenderChart(data);
    createAgeChart(data);
    createSatisfactionChart(data);
    createIncomeChart(data);

    updateEmployeeTable(data);
}

// ==========================================
// CHART CONFIGURATION
// ==========================================

Chart.defaults.font.family = "Inter, sans-serif";
Chart.defaults.color = "#8490a5";

function createChart(id, type, labels, values, label) {
    const canvas = document.getElementById(id);

    if (!canvas) return;

    if (charts[id]) {
        charts[id].destroy();
    }

    charts[id] = new Chart(canvas, {
        type: type,

        data: {
            labels: labels,

            datasets: [{
                label: label,
                data: values,

                backgroundColor: [
                    "#3978f6",
                    "#24b88a",
                    "#f4a340",
                    "#ed6a75",
                    "#8d72e8",
                    "#40b9c8"
                ],

                borderColor: "#ffffff",
                borderWidth: type === "doughnut" ? 3 : 0,
                borderRadius: type === "bar" ? 6 : 0,
                tension: 0.35,
                fill: false
            }]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,

            plugins: {
                legend: {
                    position: "bottom",
                    display: type === "doughnut",

                    labels: {
                        usePointStyle: true,
                        padding: 18
                    }
                }
            },

            scales: type === "doughnut" ? {} : {
                y: {
                    beginAtZero: true,
                    grid: {
                        color: "#edf0f6"
                    }
                },
                x: {
                    grid: {
                        display: false
                    }
                }
            }
        }
    });
}

// ==========================================
// 1. DEPARTMENT ATTRITION
// ==========================================

function createDepartmentChart(data) {
    const departments = {};

    data.forEach(employee => {
        const department = employee.Department;

        if (!departments[department]) {
            departments[department] = {
                total: 0,
                left: 0
            };
        }

        departments[department].total++;

        if (employee.Attrition === "Yes") {
            departments[department].left++;
        }
    });

    const labels = Object.keys(departments);

    const values = labels.map(department =>
        Number((
            departments[department].left /
            departments[department].total * 100
        ).toFixed(2))
    );

    createChart(
        "departmentChart",
        "bar",
        labels,
        values,
        "Attrition Rate (%)"
    );
}

// ==========================================
// 2. EMPLOYEE ATTRITION
// ==========================================

function createAttritionChart(active, left) {
    createChart(
        "attritionChart",
        "doughnut",
        ["Active Employees", "Employees Left"],
        [active, left],
        "Employees"
    );
}

// ==========================================
// 3. GENDER DISTRIBUTION
// ==========================================

function createGenderChart(data) {
    const gender = {};

    data.forEach(employee => {
        const value = employee.Gender || "Unknown";
        gender[value] = (gender[value] || 0) + 1;
    });

    createChart(
        "genderChart",
        "doughnut",
        Object.keys(gender),
        Object.values(gender),
        "Employees"
    );
}

// ==========================================
// 4. AGE DISTRIBUTION
// ==========================================

function createAgeChart(data) {
    const groups = {
        "18-25": 0,
        "26-35": 0,
        "36-45": 0,
        "46-55": 0,
        "56-65": 0
    };

    data.forEach(employee => {
        const age = Number(employee.Age);

        if (age <= 25) groups["18-25"]++;
        else if (age <= 35) groups["26-35"]++;
        else if (age <= 45) groups["36-45"]++;
        else if (age <= 55) groups["46-55"]++;
        else if (age <= 65) groups["56-65"]++;
    });

    createChart(
        "ageChart",
        "bar",
        Object.keys(groups),
        Object.values(groups),
        "Employees"
    );
}

// ==========================================
// 5. JOB SATISFACTION AND ATTRITION
// ==========================================

function createSatisfactionChart(data) {
    const satisfaction = {
        "1": 0,
        "2": 0,
        "3": 0,
        "4": 0
    };

    data.forEach(employee => {
        const score = String(employee.JobSatisfaction);

        if (score in satisfaction &&
            employee.Attrition === "Yes") {
            satisfaction[score]++;
        }
    });

    createChart(
        "satisfactionChart",
        "line",
        ["Low (1)", "Medium (2)", "High (3)", "Very High (4)"],
        Object.values(satisfaction),
        "Employees Left"
    );
}

// ==========================================
// 6. DEPARTMENT INCOME
// ==========================================

function createIncomeChart(data) {
    const income = {};

    data.forEach(employee => {
        const department = employee.Department;

        if (!income[department]) {
            income[department] = {
                total: 0,
                count: 0
            };
        }

        income[department].total += Number(employee.MonthlyIncome || 0);
        income[department].count++;
    });

    const labels = Object.keys(income);

    const values = labels.map(department =>
        Math.round(
            income[department].total /
            income[department].count
        )
    );

    createChart(
        "incomeChart",
        "bar",
        labels,
        values,
        "Average Monthly Income (₹)"
    );
}

// ==========================================
// EMPLOYEE DATA TABLE
// ==========================================

function updateEmployeeTable(data) {
    const table = document.getElementById("employeeTable");

    table.innerHTML = "";

    data.slice(0, 10).forEach(employee => {
        const row = document.createElement("tr");

        const values = [
            employee.Age,
            employee.Department,
            employee.JobRole,
            employee.Gender,
            "₹" + Number(employee.MonthlyIncome).toLocaleString("en-IN"),
            employee.Attrition
        ];

        values.forEach((value, index) => {
            const cell = document.createElement("td");
            cell.textContent = value ?? "N/A";

            if (index === 5) {
                cell.className = value === "Yes"
                    ? "attrition-yes"
                    : "attrition-no";
            }

            row.appendChild(cell);
        });

        table.appendChild(row);
    });

    document.getElementById("recordCount").textContent =
        "Showing " + Math.min(10, data.length) +
        " of " + data.length + " records";
}

// ==========================================
// CSV FILE UPLOAD
// ==========================================

document.getElementById("csvFile").addEventListener(
    "change",
    function(event) {
        const file = event.target.files[0];

        if (!file) return;

        if (!file.name.toLowerCase().endsWith(".csv")) {
            showError("Please upload a CSV file.");
            return;
        }

        Papa.parse(file, {
            header: true,
            skipEmptyLines: true,
            dynamicTyping: true,

            complete: function(results) {
                employeeData = results.data.filter(row =>
                    row.Age !== undefined &&
                    row.Department &&
                    row.Attrition
                );

                validateDataset();
            },

            error: function(error) {
                showError(error.message);
            }
        });
    }
);

// ==========================================
// DEPARTMENT FILTER EVENT
// ==========================================

document.getElementById("departmentFilter")
    .addEventListener("change", updateDashboard);

// ==========================================
// ERROR MESSAGE
// ==========================================

function showError(message) {
    console.error(message);
    alert(message);
}

// ==========================================
// START APPLICATION
// ==========================================

loadDataset();
