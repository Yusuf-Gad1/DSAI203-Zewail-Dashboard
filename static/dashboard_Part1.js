
// ========================================
// Dashboard Data
// ========================================

let schools = [];
let terms = [];
let enrollment = [];

let selectedTerm;
let checkedSchools = new Set();

let barLevel = "schools";
let currentSchool = null;

let barRoot = null;
let lineRoot = null;

const colors = [0x2878B5, 0x2A9D8F, 0xE9A23B, 0xD9534F];


// ========================================
// Load Data
// ========================================

async function loadDashboard() {

    const [schoolData, termData, enrollmentData] =
        await Promise.all([
            fetch("/api/part1/schools").then(r => r.json()),
            fetch("/api/part1/terms").then(r => r.json()),
            fetch("/api/part1/enrollment").then(r => r.json())
        ]);

    schools = schoolData;
    terms = termData;
    enrollment = enrollmentData;

    // Academic term filter
    const termFilter = document.getElementById("barTermFilter");

    terms.forEach(term => {
        termFilter.add(new Option(
            `${term.academic_year} ${term.semester}`,
            term.term_id
        ));
    });

    selectedTerm = Number(terms[terms.length - 1].term_id);
    termFilter.value = selectedTerm;

    termFilter.onchange = () => {
        selectedTerm = Number(termFilter.value);
        barLevel = "schools";
        currentSchool = null;
        renderBarChart();
    };

    // School checkboxes
    const checkboxArea = document.getElementById("schoolCheckboxes");

    schools.forEach((school, i) => {
        const id = Number(school.school_id);
        checkedSchools.add(id);

        const label = document.createElement("label");
        label.className = "school-checkbox";

        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.checked = true;

        const marker = document.createElement("span");
        marker.style.cssText =
            `width:10px;height:10px;border-radius:50%;` +
            `background:#${colors[i].toString(16)};display:inline-block`;

        checkbox.onchange = () => {
            checkbox.checked
                ? checkedSchools.add(id)
                : checkedSchools.delete(id);

            renderLineChart();
        };

        label.append(checkbox, marker, school.school_name);
        checkboxArea.appendChild(label);
    });

    // Select all checkboxes
    document.getElementById("selectAllButton").onclick = () => {
        checkedSchools = new Set(
            schools.map(s => Number(s.school_id))
        );

        checkboxArea.querySelectorAll("input").forEach(box => {
            box.checked = true;
        });

        renderLineChart();
    };

    // Back button
    document.getElementById("backButton").onclick = () => {
        barLevel = "schools";
        currentSchool = null;
        renderBarChart();
    };

    renderBarChart();
    renderLineChart();
}


// ========================================
// Bar Chart: Schools and Programs
// ========================================

function renderBarChart() {

    if (barRoot) barRoot.dispose();

    const backButton = document.getElementById("backButton");
    const title = document.getElementById("barChartTitle");
    const subtitle = document.getElementById("barChartSubtitle");
    const hint = document.getElementById("barChartHint");

    const rows = enrollment.filter(item =>
        Number(item.term_id) === selectedTerm
    );

    const groups = new Map();

    rows.forEach(item => {

        const id = barLevel === "schools"
            ? Number(item.school_id)
            : Number(item.program_id);

        const name = barLevel === "schools"
            ? item.school_name
            : item.program_name;

        if (!groups.has(id)) {
            groups.set(id, {
                id: id,
                name: name,
                students: 0
            });
        }

        groups.get(id).students += Number(item.student_count);

    });

    const data = [...groups.values()]
        .sort((a, b) => b.students - a.students);

    // Update chart titles
    if (barLevel === "schools") {
        title.textContent = "Students by School";
        subtitle.textContent = "Compare student enrollment across schools";
        hint.textContent = "Click a school bar to explore its programs.";
        backButton.hidden = true;
    } else {
        title.textContent = "Students by Program";
        subtitle.textContent = currentSchool.school_name;
        hint.textContent = "Showing programs in the selected school.";
        backButton.hidden = false;
    }

    const root = am5.Root.new("barChart");
    barRoot = root;

    root.setThemes([am5themes_Animated.new(root)]);

    const chart = root.container.children.push(
        am5xy.XYChart.new(root, {
            panX: false,
            panY: false,
            wheelX: "none",
            wheelY: "none"
        })
    );

    // X Axis
    const xAxis = chart.xAxes.push(
        am5xy.ValueAxis.new(root, {
            min: 0,
            renderer: am5xy.AxisRendererX.new(root, {})
        })
    );

    // Y Axis
    const yAxis = chart.yAxes.push(
        am5xy.CategoryAxis.new(root, {
            categoryField: "name",
            renderer: am5xy.AxisRendererY.new(root, {
                inversed: true
            })
        })
    );

    yAxis.data.setAll(data);

    // Bar Series
    const series = chart.series.push(
        am5xy.ColumnSeries.new(root, {
            name: "Students",
            xAxis: xAxis,
            yAxis: yAxis,
            valueXField: "students",
            categoryYField: "name",
            tooltip: am5.Tooltip.new(root, {
                labelText: "{categoryY}: {valueX} students"
            })
        })
    );

    series.columns.template.setAll({
        height: am5.percent(55),
        cornerRadiusTR: 6,
        cornerRadiusBR: 6,
        fill: am5.color(barLevel === "schools" ? colors[0] : colors[1]),
        strokeOpacity: 0,
        cursorOverStyle: "pointer"
    });

    // Drill-down: School -> Programs
    if (barLevel === "schools") {
        series.columns.template.events.on("click", event => {

            const item = event.target.dataItem.dataContext;

            currentSchool = schools.find(s =>
                Number(s.school_id) === item.id
            );

            barLevel = "programs";
            renderBarChart();
        });
    }

    series.data.setAll(data);
    series.appear(800);
    chart.appear(800, 100);
}


// ========================================
// Calculate Average Enrollment by Year
// ========================================

function getYearlyData() {

    const termTotals = new Map();

    // Total students per school in each term
    enrollment.forEach(item => {

        const key = `${item.school_id}_${item.term_id}`;

        if (!termTotals.has(key)) {
            termTotals.set(key, {
                school_id: Number(item.school_id),
                academic_year: item.academic_year,
                students: 0
            });
        }

        termTotals.get(key).students += Number(item.student_count);
    });

    // Group terms by school and academic year
    const yearly = new Map();

    termTotals.forEach(item => {

        const key = `${item.school_id}_${item.academic_year}`;

        if (!yearly.has(key)) {
            yearly.set(key, {
                school_id: item.school_id,
                academic_year: item.academic_year,
                total: 0,
                count: 0
            });
        }

        const group = yearly.get(key);
        group.total += item.students;
        group.count++;

    });

    return [...yearly.values()].map(item => ({
        school_id: item.school_id,
        academic_year: item.academic_year,
        students: Math.round(item.total / item.count)
    }));
}


// ========================================
// Line Chart: Enrollment Trend by School
// ========================================

function renderLineChart() {

    if (lineRoot) lineRoot.dispose();

    const container = document.getElementById("lineChart");

    if (checkedSchools.size === 0) {
        lineRoot = null;
        container.innerHTML =
            "<p style='padding:20px;color:#718096'>" +
            "Select at least one school.</p>";
        return;
    }

    const root = am5.Root.new("lineChart");
    lineRoot = root;

    root.setThemes([am5themes_Animated.new(root)]);

    const chart = root.container.children.push(
        am5xy.XYChart.new(root, {
            panX: true,
            panY: false,
            wheelX: "panX",
            wheelY: "none"
        })
    );

    const yearlyData = getYearlyData();

    const years = [...new Set(
        terms.map(t => t.academic_year)
    )];

    // X Axis: Academic Years
    const xAxis = chart.xAxes.push(
        am5xy.CategoryAxis.new(root, {
            categoryField: "year",
            renderer: am5xy.AxisRendererX.new(root, {})
        })
    );

    xAxis.data.setAll(years.map(year => ({
        year: year
    })));

    // Y Axis: Students
    const yAxis = chart.yAxes.push(
        am5xy.ValueAxis.new(root, {
            min: 0,
            renderer: am5xy.AxisRendererY.new(root, {})
        })
    );

    // One line per selected school
    schools.forEach((school, i) => {

        const id = Number(school.school_id);

        if (!checkedSchools.has(id)) return;

        const color = am5.color(colors[i % colors.length]);

        const data = yearlyData
            .filter(item => item.school_id === id)
            .map(item => ({
                year: item.academic_year,
                students: item.students
            }))
            .sort((a, b) => a.year.localeCompare(b.year));

        const series = chart.series.push(
            am5xy.LineSeries.new(root, {
                name: school.school_name,
                xAxis: xAxis,
                yAxis: yAxis,
                categoryXField: "year",
                valueYField: "students",
                stroke: color,
                fill: color,
                tooltip: am5.Tooltip.new(root, {
                    labelText: "{name}\n{categoryX}: {valueY} students"
                })
            })
        );

        series.strokes.template.setAll({
            strokeWidth: 3
        });

        series.data.setAll(data);
        series.appear(800);
    });

    chart.appear(800, 100);
}


// ========================================
// Start Dashboard
// ========================================

loadDashboard();
