// ========================================
// Dashboard Data
// ========================================

let schools = [];
let scatterData = [];
let facultyData = [];

let scatterRoot = null;
let facultyRoot = null;

const colors = [0x2878B5, 0x2A9D8F, 0xE9A23B, 0xD9534F];


// ========================================
// Load Data
// ========================================

async function loadDashboard() {

    const [schoolData, scatterRows, facultyRows] =
        await Promise.all([
            fetch("/api/part3/schools").then(r => r.json()),
            fetch("/api/part3/scatter").then(r => r.json()),
            fetch("/api/part3/faculty").then(r => r.json())
        ]);

    schools = schoolData;
    scatterData = scatterRows;
    facultyData = facultyRows;

    renderScatterChart();
    renderFacultyChart();
}


// ========================================
// Scatter Chart: GPA vs Annual Tuition
// Bubble size = number of students
// ========================================

function renderScatterChart() {

    if (scatterRoot) scatterRoot.dispose();

    const studentCounts = scatterData.map(item => item.student_count);
    const minStudents = Math.min(...studentCounts);
    const maxStudents = Math.max(...studentCounts);

    const root = am5.Root.new("scatterChart");
    scatterRoot = root;

    root.setThemes([am5themes_Animated.new(root)]);

    const chart = root.container.children.push(
        am5xy.XYChart.new(root, {
            panX: false,
            panY: false,
            wheelX: "none",
            wheelY: "none",
            layout: root.verticalLayout
        })
    );

    // X Axis: Annual Tuition
    const xAxis = chart.xAxes.push(
        am5xy.ValueAxis.new(root, {
            extraMin: 0.05,
            extraMax: 0.05,
            renderer: am5xy.AxisRendererX.new(root, {})
        })
    );

    xAxis.children.push(
        am5.Label.new(root, {
            text: "Annual Tuition (EGP)",
            x: am5.p50,
            centerX: am5.p50
        })
    );

    // Y Axis: Average GPA
    const yAxis = chart.yAxes.push(
        am5xy.ValueAxis.new(root, {
            min: 0,
            max: 4,
            renderer: am5xy.AxisRendererY.new(root, {})
        })
    );

    yAxis.children.unshift(
        am5.Label.new(root, {
            rotation: -90,
            text: "Average GPA",
            y: am5.p50,
            centerX: am5.p50
        })
    );

    // One series per school
    schools.forEach((school, i) => {

        const color = am5.color(colors[i % colors.length]);

        const data = scatterData.filter(item =>
            Number(item.school_id) === Number(school.school_id)
        );

        const circleTemplate = am5.Template.new({});

        const series = chart.series.push(
            am5xy.LineSeries.new(root, {
                name: school.school_name,
                xAxis: xAxis,
                yAxis: yAxis,
                valueXField: "annual_tuition",
                valueYField: "average_gpa",
                valueField: "student_count",
                calculateAggregates: true,
                fill: color,
                stroke: color
            })
        );

        series.strokes.template.set("visible", false);

        series.bullets.push(function () {
            return am5.Bullet.new(root, {
                sprite: am5.Circle.new(root, {
                    fill: color,
                    fillOpacity: 0.75,
                    stroke: color,
                    strokeOpacity: 0,
                    tooltipText:
                        "{program_name}\n" +
                        "Tuition: {valueX}\n" +
                        "GPA: {valueY}\n" +
                        "Students: {value}"
                }, circleTemplate)
            });
        });

        series.set("heatRules", [{
            target: circleTemplate,
            min: 8,
            max: 28,
            minValue: minStudents,
            maxValue: maxStudents,
            dataField: "value",
            key: "radius"
        }]);

        series.data.setAll(data);
        series.appear(800);
    });

    // Legend
    const legend = chart.children.push(
        am5.Legend.new(root, {
            centerX: am5.p50,
            x: am5.p50
        })
    );

    legend.markers.template.setAll({
        width: 14,
        height: 14
    });

    legend.data.setAll(chart.series.values);

    chart.appear(800, 100);
}


// ========================================
// Stacked Bar Chart: Faculty by Employment Type
// ========================================

function renderFacultyChart() {

    if (facultyRoot) facultyRoot.dispose();

    const data = facultyData.map(item => ({
        school_name: item.school_name,
        full_time: item.full_time_count,
        part_time: item.part_time_count
    }));

    const root = am5.Root.new("facultyChart");
    facultyRoot = root;

    root.setThemes([am5themes_Animated.new(root)]);

    const chart = root.container.children.push(
        am5xy.XYChart.new(root, {
            panX: false,
            panY: false,
            wheelX: "none",
            wheelY: "none",
            layout: root.verticalLayout
        })
    );

    // X Axis: Number of Faculty
    const xAxis = chart.xAxes.push(
        am5xy.ValueAxis.new(root, {
            min: 0,
            renderer: am5xy.AxisRendererX.new(root, {})
        })
    );

    xAxis.children.push(
        am5.Label.new(root, {
            text: "Number of Faculty Members",
            x: am5.p50,
            centerX: am5.p50
        })
    );

    // Y Axis: Schools
    const yAxis = chart.yAxes.push(
        am5xy.CategoryAxis.new(root, {
            categoryField: "school_name",
            renderer: am5xy.AxisRendererY.new(root, {
                inversed: true
            })
        })
    );

    yAxis.data.setAll(data);

    // Full-time series
    addFacultySeries(
        chart, root, xAxis, yAxis, data,
        "Full-time", "full_time", colors[0]
    );

    // Part-time series
    addFacultySeries(
        chart, root, xAxis, yAxis, data,
        "Part-time", "part_time", colors[2]
    );

    // Legend
    const legend = chart.children.push(
        am5.Legend.new(root, {
            centerX: am5.p50,
            x: am5.p50
        })
    );

    legend.data.setAll(chart.series.values);

    chart.appear(800, 100);
}


// ========================================
// Add One Stacked Series to Faculty Chart
// ========================================

function addFacultySeries(chart, root, xAxis, yAxis, data, name, field, color) {

    const series = chart.series.push(
        am5xy.ColumnSeries.new(root, {
            name: name,
            stacked: true,
            xAxis: xAxis,
            yAxis: yAxis,
            valueXField: field,
            categoryYField: "school_name",
            fill: am5.color(color),
            stroke: am5.color(color),
            tooltip: am5.Tooltip.new(root, {
                labelText: "{categoryY}\n" + name + ": {valueX}"
            })
        })
    );

    series.columns.template.setAll({
        height: am5.percent(55),
        cornerRadiusTR: 6,
        cornerRadiusBR: 6,
        strokeOpacity: 0
    });

    series.data.setAll(data);
    series.appear(800);
}


// ========================================
// Start Dashboard
// ========================================

loadDashboard();
