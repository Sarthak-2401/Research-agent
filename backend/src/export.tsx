import ExcelJS from "exceljs";
import { latest, ref } from "../../agents/src/research.tsx";
export async function workbook(rows: any[]) {
  const w = new ExcelJS.Workbook();
  const s = w.addWorksheet("Startups"),
    p = w.addWorksheet("People"),
    e = w.addWorksheet("Evidence");
  s.addRow(ref.headers);
  p.addRow([
    "Company",
    "Category",
    "Name",
    "Designation",
    "Profile",
    "Activity rank",
    "Activity evidence",
  ]);
  e.addRow([
    "Company",
    "Funding date",
    "Evidence type",
    "Source",
    "Notes",
    "Priority rationale",
  ]);
  const link = (cell: any, h: any) => {
    if (h?.url) {
      cell.value = { text: h.platform || h.label || h.url, hyperlink: h.url };
      if (h.rank === "1")
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: "FFDDE6FF" },
        };
    }
  };
  for (const r of [...latest(rows)].sort((a, b) =>
    b.date.localeCompare(a.date),
  )) {
    s.addRow([
      r.name,
      r.theme,
      r.intern,
      [r.amount, r.round].filter(Boolean).join(" / "),
      new Date(r.date + "T00:00:00Z"),
    ]);
    const i = s.rowCount;
    s.getCell(i, 1).value = {
      text: r.name,
      hyperlink: r.sources.find((x: any) => x.kind === "Funding")?.url,
    };
    for (const [group, col] of [
      ["Founder", 6],
      ["Technical", 9],
    ] as any) {
      const people = r.people.filter((x: any) => x.group === group);
      s.getCell(i, col).value =
        people
          .map((x: any) => x.name + (col === 9 && x.role ? ` (${x.role})` : ""))
          .join(", ") || "Not Found";
      const profiles = people.flatMap((x: any) => x.profiles);
      const unranked = profiles.filter((x: any) => !x.rank);
      for (let j = 1; j <= 2; j++) {
        const h =
          profiles.find((x: any) => x.rank === String(j)) || unranked.shift();
        if (h) link(s.getCell(i, col + j), h);
        else s.getCell(i, col + j).value = "Not Found";
      }
    }
    s.getCell(i, 12).value = r.priority;
    s.getCell(i, 13).value = r.applied;
    for (const x of r.people)
      for (const h of x.profiles.length ? x.profiles : [{}]) {
        p.addRow([
          r.name,
          x.group,
          x.name,
          x.role,
          h.platform || "Not Found",
          h.rank || "Unranked",
          h.note || "",
        ]);
        if (h.url) link(p.getCell(p.rowCount, 5), h);
      }
  }
  for (const r of rows)
    for (const x of r.sources) {
      e.addRow([
        r.name,
        new Date(r.date + "T00:00:00Z"),
        x.kind,
        x.label,
        x.note,
        r.rationale,
      ]);
      if (x.url) link(e.getCell(e.rowCount, 4), x);
    }
  const widths = [
    [28, 49, 24, 28, 17, 36, 19, 19, 34, 19, 19, 20, 22],
    [29, 16, 27, 29, 18, 15, 65],
    [30, 17, 27, 32, 60, 60],
  ];
  [s, p, e].forEach((sheet, si) => {
    sheet.views = [{ state: "frozen", ySplit: 1 }];
    sheet.autoFilter = {
      from: { row: 1, column: 1 },
      to: { row: sheet.rowCount, column: sheet.columnCount },
    };
    sheet.getRow(1).height = 28;
    sheet.getRow(1).eachCell((c: any) => {
      c.font = { bold: true, color: { argb: "FFFFFFFF" } };
      c.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FF830000" },
      };
    });
    widths[si].forEach((width, j) => (sheet.getColumn(j + 1).width = width));
    sheet.eachRow((row: any) => {
      row.height = 48;
      row.alignment = { vertical: "middle", wrapText: true };
    });
  });
  s.getColumn(5).numFmt = "dd mmm yyyy";
  e.getColumn(2).numFmt = "dd mmm yyyy";
  const validation = (col: string, values: string) =>
    s.getColumn(col).eachCell((c: any, row: number) => {
      if (row > 1)
        c.dataValidation = {
          type: "list",
          formulae: [`"${values}"`],
          showErrorMessage: true,
        };
    });
  validation("C", "Yes,No,Not Verified");
  validation("L", "High,Medium,Low");
  validation("M", "Yes,No,Planning to Apply");
  return Buffer.from(await w.xlsx.writeBuffer());
}
