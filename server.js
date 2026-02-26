const express = require("express");
const multer = require("multer");
const fs = require("fs");
const csv = require("csv-parser");
const cors = require("cors");
const { Parser } = require("json2csv");

const app = express();
app.use(cors());
app.use(express.json());

// Storage for uploaded files
const upload = multer({ dest: "uploads/" });

// =============== UPLOAD CSV & RUN ETL ==================
app.post("/run-etl", upload.single("file"), (req, res) => {
  const filePath = req.file.path;
  const rows = [];

  fs.createReadStream(filePath)
    .pipe(csv())
    .on("data", (row) => {
      rows.push({
        Name: row.Name.toUpperCase(),
        Value: Number(row.Value) * 2,
        Timestamp: new Date().toISOString(),
      });
    })
    .on("end", () => {
      const parser = new Parser();
      const outputCSV = parser.parse(rows);

      // Save output file
      fs.writeFileSync("./output/output.csv", outputCSV);

      // Delete uploaded file after use
      fs.unlinkSync(filePath);

      res.json({
        message: "ETL Completed",
        rows: rows.length,
        preview: rows.slice(0, 5),
        downloadUrl: "http://localhost:5000/download"
      });
    });
});

// ============= DOWNLOAD OUTPUT CSV ==================
app.get("/download", (req, res) => {
  res.download("./output/output.csv");
});

// Start Server
app.listen(5000, () => {
  console.log("Server running at http://localhost:5000");
});
