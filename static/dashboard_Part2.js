const financialData = {
    "Business": {
        revenue: [12, 15, 8],
        expenses: [8, 10, 5]
    },
    "Computer Science": {
        revenue: [18, 22, 12],
        expenses: [11, 14, 8]
    },
    "Engineering": {
        revenue: [25, 28, 16],
        expenses: [19, 21, 12]
    },
    "Science": {
        revenue: [14, 17, 10],
        expenses: [9, 12, 7]
    }
};

const yearMultipliers = {
    "2024": 0.85,
    "2025": 0.93,
    "2026": 1
};

const yearFilter = document.getElementById("yearFilter");
const schoolInputs = document.querySelectorAll('input[name="school"]');

let donutRoot;
let barRoot;

function getCurrentData() {

    let selectedSchool = document.querySelector(
        'input[name="school"]:checked'
    ).value;

    let multiplier = yearMultipliers[yearFilter.value];

    let revenue = [0, 0, 0];
    let expenses = [0, 0, 0];

    for (let school in financialData) {

        if (selectedSchool === "All" || selectedSchool === school) {

            for (let i = 0; i < 3; i++) {
                revenue[i] += financialData[school].revenue[i] * multiplier;
                expenses[i] += financialData[school].expenses[i] * multiplier;
            }
        }
    }

    let totalRevenue = revenue[0] + revenue[1] + revenue[2];
    let totalExpenses = expenses[0] + expenses[1] + expenses[2];

    return {
        revenue: revenue,
        expenses: expenses,
        totalRevenue: totalRevenue,
        totalExpenses: totalExpenses
    };
}

function updateSummary(data) {

    document.getElementById("totalRevenue").textContent =
        data.totalRevenue.toFixed(2);

    document.getElementById("totalExpenses").textContent =
        data.totalExpenses.toFixed(2);

    document.getElementById("netBalance").textContent =
        (data.totalRevenue - data.totalExpenses).toFixed(2);
}

function createDonutChart(data) {

    if (donutRoot) {
        donutRoot.dispose();
    }

    donutRoot = am5.Root.new("part2DonutChart");

    donutRoot.setThemes([
        am5themes_Animated.new(donutRoot)
    ]);

    let chart = donutRoot.container.children.push(
        am5percent.PieChart.new(donutRoot, {
            innerRadius: am5.percent(65)
        })
    );

    let series = chart.series.push(
        am5percent.PieSeries.new(donutRoot, {
            valueField: "value",
            categoryField: "category"
        })
    );

    series.get("colors").set("colors", [
        am5.color("#3988c8"),
        am5.color("#a9d7f5")
    ]);

    series.slices.template.setAll({
        stroke: am5.color("#ffffff"),
        strokeWidth: 3,
        tooltipText: "{category}: {value} Million EGP"
    });

    series.labels.template.set("forceHidden", true);
    series.ticks.template.set("forceHidden", true);

    series.data.setAll([
        { category: "Revenue", value: data.totalRevenue },
        { category: "Expenses", value: data.totalExpenses }
    ]);

    let legend = chart.children.push(
        am5.Legend.new(donutRoot, {
            centerX: am5.percent(50),
            x: am5.percent(50),
            marginTop: 10
        })
    );

    legend.data.setAll(series.dataItems);

    series.appear(1000);
    chart.appear(1000);
}

function createBarChart(data) {

    if (barRoot) {
        barRoot.dispose();
    }

    barRoot = am5.Root.new("part2BarChart");

    barRoot.setThemes([
        am5themes_Animated.new(barRoot)
    ]);

    let chart = barRoot.container.children.push(
        am5xy.XYChart.new(barRoot, {
            layout: barRoot.verticalLayout
        })
    );

    let xAxis = chart.xAxes.push(
        am5xy.CategoryAxis.new(barRoot, {
            categoryField: "term",
            renderer: am5xy.AxisRendererX.new(barRoot, {})
        })
    );

    let yAxis = chart.yAxes.push(
        am5xy.ValueAxis.new(barRoot, {
            min: 0,
            extraMax: 0.1,
            renderer: am5xy.AxisRendererY.new(barRoot, {})
        })
    );

    let chartData = [
        {
            term: "Fall",
            revenue: data.revenue[0],
            expenses: data.expenses[0]
        },
        {
            term: "Spring",
            revenue: data.revenue[1],
            expenses: data.expenses[1]
        },
        {
            term: "Summer",
            revenue: data.revenue[2],
            expenses: data.expenses[2]
        }
    ];

    xAxis.data.setAll(chartData);

    let revenueSeries = chart.series.push(
        am5xy.ColumnSeries.new(barRoot, {
            name: "Revenue",
            xAxis: xAxis,
            yAxis: yAxis,
            valueYField: "revenue",
            categoryXField: "term"
        })
    );

    revenueSeries.columns.template.setAll({
        fill: am5.color("#3988c8"),
        stroke: am5.color("#3988c8"),
        width: am5.percent(45),
        cornerRadiusTL: 5,
        cornerRadiusTR: 5,
        tooltipText: "Revenue: {valueY} Million EGP"
    });

    revenueSeries.data.setAll(chartData);

    let expensesSeries = chart.series.push(
        am5xy.ColumnSeries.new(barRoot, {
            name: "Expenses",
            xAxis: xAxis,
            yAxis: yAxis,
            valueYField: "expenses",
            categoryXField: "term"
        })
    );

    expensesSeries.columns.template.setAll({
        fill: am5.color("#a9d7f5"),
        stroke: am5.color("#a9d7f5"),
        width: am5.percent(45),
        cornerRadiusTL: 5,
        cornerRadiusTR: 5,
        tooltipText: "Expenses: {valueY} Million EGP"
    });

    expensesSeries.data.setAll(chartData);

    let legend = chart.children.push(
        am5.Legend.new(barRoot, {
            centerX: am5.percent(50),
            x: am5.percent(50),
            marginTop: 12
        })
    );

    legend.data.setAll(chart.series.values);

    revenueSeries.appear(800);
    expensesSeries.appear(800);
    chart.appear(1000);
}

function updateDashboard() {

    let data = getCurrentData();

    updateSummary(data);
    createDonutChart(data);
    createBarChart(data);
}

yearFilter.addEventListener("change", updateDashboard);

schoolInputs.forEach(function(input) {
    input.addEventListener("change", updateDashboard);
});

updateDashboard();