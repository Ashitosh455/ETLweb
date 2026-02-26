let originalData = [];
let transformedData = [];
let headers = [];

document.getElementById("csvInput").addEventListener("change", function (e) {
    let file = e.target.files[0];

    Papa.parse(file, {
        header: true,
        skipEmptyLines: true,
        complete: function (results) {
            originalData = results.data;
            headers = results.meta.fields;

            gsap.from("#missingSection", { opacity: 0, y: 30, duration: 0.8 });

            analyzeMissingValues();
        }
    });
});

function analyzeMissingValues() {
    const missing = {};
    const summary = {};

    headers.forEach(col => {
        let colValues = originalData.map(row => row[col]);

        // Count missing values
        missing[col] = colValues.filter(v => v === "" || v == null).length;

        // Summary stats
        let validNums = colValues.filter(v => !isNaN(v) && v !== "");
        validNums = validNums.map(Number);

        summary[col] = {
            min: Math.min(...validNums),
            max: Math.max(...validNums),
            mean: (validNums.reduce((a, b) => a + b, 0) / validNums.length).toFixed(2)
        };
    });

    renderMissingTable(missing, summary);
}

function renderMissingTable(missing, summary) {
    let html = `<h2 class="text-2xl mb-4">Missing Value Report</h2>`;
    html += `<table class="w-full text-left border border-gray-700">`;

    html += `<tr class="bg-gray-700">
        <th class="p-2">Column</th>
        <th class="p-2">Missing</th>
        <th class="p-2">Min</th>
        <th class="p-2">Max</th>
        <th class="p-2">Mean</th>
    </tr>`;

    headers.forEach(col => {
        html += `
            <tr class="border-t border-gray-700">
                <td class="p-2">${col}</td>
                <td class="p-2">${missing[col]}</td>
                <td class="p-2">${summary[col].min}</td>
                <td class="p-2">${summary[col].max}</td>
                <td class="p-2">${summary[col].mean}</td>
            </tr>
        `;
    });

    html += "</table>";

    document.getElementById("missingSection").innerHTML = html;
    document.getElementById("missingSection").classList.remove("hidden");
    document.getElementById("cleanOptions").classList.remove("hidden");
}

function cleanData(type) {
    transformedData = JSON.parse(JSON.stringify(originalData)); // Deep copy

    headers.forEach(col => {
        let colValues = transformedData.map(row => (row[col] === "" ? null : row[col]));

        if (type === "forward") {
            let last = null;
            colValues.forEach((v, i) => {
                if (v !== null) last = v;
                else transformedData[i][col] = last;
            });
        }

        if (type === "backward") {
            let next = null;
            for (let i = colValues.length - 1; i >= 0; i--) {
                if (colValues[i] !== null) next = colValues[i];
                else transformedData[i][col] = next;
            }
        }

        if (type === "mean") {
            let validNums = colValues.filter(v => !isNaN(v) && v !== null).map(Number);
            let mean = validNums.reduce((a, b) => a + b, 0) / validNums.length;

            transformedData.forEach((row, i) => {
                if (row[col] === "" || row[col] == null) row[col] = mean.toFixed(2);
            });
        }

        if (type === "drop") {
            transformedData = transformedData.filter(row => {
                return Object.values(row).every(v => v !== "" && v != null);
            });
        }
    });

    renderTransformedTable();
}

function renderTransformedTable() {
    let html = `<h2 class="text-2xl mb-4">Transformed Data</h2>`;
    html += `<table class="w-full text-left border border-gray-700">`;

    html += `<tr class="bg-gray-700">
        ${headers.map(h => `<th class="p-2">${h}</th>`).join("")}
    </tr>`;

    transformedData.forEach(row => {
        html += `<tr class="border-t border-gray-700">`;
        headers.forEach(col => {
            html += `<td class="p-2">${row[col]}</td>`;
        });
        html += `</tr>`;
    });

    html += "</table>";

    document.getElementById("outputSection").innerHTML = html;
    document.getElementById("outputSection").classList.remove("hidden");
    document.getElementById("downloadSection").classList.remove("hidden");
}

function downloadCSV() {
    let csv = Papa.unparse(transformedData);

    let blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    let url = URL.createObjectURL(blob);

    let a = document.createElement("a");
    a.href = url;
    a.download = "transformed_output.csv";
    a.click();
}
