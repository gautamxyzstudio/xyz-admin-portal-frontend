/* eslint-disable @typescript-eslint/no-explicit-any */
import type { ICompany, IPayslip } from "./payroll.types";
import { monthName } from "./payrollUtils";

/* The studio's payslip layout: black grid, Times-style headings, Arial-style text. */

let pdfMakePromise: Promise<any> | null = null;
const loadPdfMake = () => {
  pdfMakePromise ??= Promise.all([import("pdfmake/build/pdfmake"), import("./payslipFonts")])
    .then(([pm, { PAYSLIP_FONTS }]: any[]) => ({ pdfMake: pm.default || pm, vfs: PAYSLIP_FONTS }))
    .catch((err) => {
      pdfMakePromise = null; // let the next click try again
      throw err;
    });
  return pdfMakePromise;
};

const FONTS = {
  Sans: { normal: "sans.ttf", bold: "sansBold.ttf", italics: "sans.ttf", bolditalics: "sansBold.ttf" },
  Serif: { normal: "serifBold.ttf", bold: "serifBold.ttf", italics: "serifBold.ttf", bolditalics: "serifBold.ttf" },
};

const rupees = (n: number) =>
  `₹${(Number(n) || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** "2025-01-02" -> "2nd January 2025" */
const longDate = (date: string, withYear = true) => {
  const [y, m, d] = date.split("-").map(Number);
  const suffix = d % 100 >= 11 && d % 100 <= 13 ? "th" : (["th", "st", "nd", "rd"][d % 10] ?? "th");
  const month = new Date(Date.UTC(y, m - 1, 1)).toLocaleString("en-US", { month: "long", timeZone: "UTC" });
  return `${d}${suffix} ${month}${withYear ? ` ${y}` : ""}`;
};

const ONES = [
  "", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve",
  "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen",
];
const TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

/** Indian system: crore, lakh, thousand, hundred. */
const numberWords = (n: number): string => {
  if (n < 20) return ONES[n];
  if (n < 100) return `${TENS[Math.floor(n / 10)]} ${ONES[n % 10]}`.trim();
  const [size, name] = (
    [
      [10_000_000, "Crore"],
      [100_000, "Lakh"],
      [1000, "Thousand"],
      [100, "Hundred"],
    ] as [number, string][]
  ).find(([s]) => n >= s)!;
  return `${numberWords(Math.floor(n / size))} ${name} ${numberWords(n % size)}`.trim();
};

/** 12000.5 -> "Rupees Twelve Thousand and Fifty Paise Only" */
export const amountInWords = (amount: number) => {
  const total = Math.round(amount * 100);
  const whole = Math.floor(total / 100);
  const paise = total % 100;
  return `Rupees ${numberWords(whole) || "Zero"}${paise ? ` and ${numberWords(paise)} Paise` : ""} Only`;
};

const WIDTH = 515; // A4 minus 40pt margins
const COLUMNS = [102, 72, 104, 105, 66, 66]; // earnings: name, amount, YTD; deductions: the same

/** Black grid; columns that should have no inner lines are drawn with colSpan. */
const grid = {
  hLineWidth: () => 0.8,
  vLineWidth: () => 0.8,
  hLineColor: () => "#000000",
  vLineColor: () => "#000000",
  paddingLeft: () => 2,
  paddingRight: () => 2,
  paddingTop: () => 3,
  paddingBottom: () => 2,
};
// pdfmake counts padding and lines on top of the column widths
const inner = (widths: number[]) => widths.map((w) => w - 4.8);

export const downloadPayslip = async (p: IPayslip, company: ICompany, paidOn?: string | null) => {
  const { pdfMake, vfs } = await loadPdfMake();
  const { employee, amounts: a, salary, ytd } = p;
  const grossEarnings = a.earnedGross + a.bonus;
  const totalDeductions = a.lopAmount + a.otherDeduction;
  const reimbursement = a.reimbursement ?? 0;

  /* ---------- summary ---------- */
  const monthStart = `${p.month}-01`;
  const joined = employee.joining_date;
  const from = joined && joined > monthStart ? joined : monthStart;
  // the last day paid for: earlier than month end if they left, or the month was not over yet
  const lastDay = Number(from.slice(8)) + Math.max(1, p.attendance.employedDays) - 1;
  const to = `${p.month}-${String(Math.min(p.attendance.daysInMonth, lastDay)).padStart(2, "0")}`;
  const summary = [
    `Employee Name : ${employee.name}`,
    `Designation : ${employee.designation || "-"}`,
    `Date of Joining : ${joined ? longDate(joined) : "-"}`,
    `Pay Period : ${longDate(from, false)} To ${longDate(to)}`,
    `Pay Date : ${paidOn ? longDate(paidOn) : "-"}`,
    `A/C Number : ${salary.account_number || "-"}`,
  ];

  /* ---------- earnings and deductions, side by side ---------- */
  type Row = [label: string, amount: number, year: number];
  const used = (rows: Row[]) => rows.filter(([, amount, year]) => amount > 0 || year > 0);
  const earnings = used([
    ["Basic", a.earned.basic, ytd?.basic ?? 0],
    ["HRA", a.earned.hra, ytd?.hra ?? 0],
    ["Other Allowances", a.earned.allowance, ytd?.allowance ?? 0],
    ["Bonus", a.bonus, ytd?.bonus ?? 0],
  ]);
  const deductions = used([
    [`Unpaid Days (${a.lopDays})`, a.lopAmount, ytd?.unpaid ?? 0],
    ["Other Deduction", a.otherDeduction, ytd?.other ?? 0],
  ]);
  if (!earnings.length) earnings.push(["Earning", 0, 0]);
  if (!deductions.length) deductions.push(["Deduction", 0, 0]);
  const cells = (row?: Row) =>
    row ? [row[0], rupees(row[1]), rupees(row[2])] : [" ", "", ""];
  const b = (text: string, extra = {}) => ({ text, bold: true, ...extra });
  const lineRows = Array.from({ length: Math.max(earnings.length, deductions.length) + 1 }, (_, i) => [
    ...cells(earnings[i]),
    ...cells(deductions[i]),
  ]);

  const centred = (text: string, fontSize: number) => [{ text, font: "Serif", fontSize, alignment: "center" }];
  const netRow = (label: string, value: number, bold = false) => [
    label,
    { text: rupees(value), alignment: "right", bold },
  ];

  const table = (widths: number[], body: any[], extra = {}) => ({
    table: { widths: inner(widths), body, dontBreakRows: true },
    layout: grid,
    margin: [0, -0.8, 0, 0], // share one border with the table above
    ...extra,
  });
  const SPLIT = COLUMNS[0] + COLUMNS[1] + COLUMNS[2];
  const AMOUNT = COLUMNS[4] + COLUMNS[5];

  const doc = {
    pageSize: "A4",
    pageMargins: [40, 40, 40, 40],
    info: { title: `Payslip ${monthName(p.month)} - ${employee.name}`, author: company.name },
    defaultStyle: { font: "Sans", fontSize: 9, color: "#000000" },
    content: [
      table(
        [WIDTH],
        [
          centred(company.name, 21),
          ...(company.subtitle || company.address
            ? [centred([company.subtitle, company.address].filter(Boolean).join("\n"), 12.5)]
            : []),
          centred(`Payslip for the Month of ${monthName(p.month)}`, 18),
        ],
      ),
      table(
        [SPLIT, WIDTH - SPLIT],
        [
          [
            b("Employee Pay Summary"),
            {
              rowSpan: summary.length + 1,
              margin: [0, 32, 0, 0],
              alignment: "center",
              stack: [
                { text: "Employee Net Pay", fontSize: 12 },
                b(rupees(a.net), { fontSize: 11, margin: [0, 5, 0, 0] }),
              ],
            },
          ],
          ...summary.map((line) => [line, ""]),
        ],
        {
          // light lines between the summary rows, as in a spreadsheet
          layout: {
            ...grid,
            hLineWidth: (i: number, node: any) => (i === 0 || i === node.table.body.length ? 0.8 : 0.5),
            hLineColor: (i: number, node: any) => (i === 0 || i === node.table.body.length ? "#000000" : "#CCCCCC"),
          },
        },
      ),
      table(COLUMNS, [
        ["EARNINGS", "AMOUNT", "YTD", "DEDUCTIONS", "AMOUNT", "YTD"].map((t) => b(t)),
        ...lineRows,
        [b("Gross Earnings"), b(rupees(grossEarnings)), "", b("Total Deductions"), b(rupees(totalDeductions)), ""],
      ]),
      table(
        [WIDTH - AMOUNT, AMOUNT],
        [
          [b("NETPAY"), b("AMOUNT", { alignment: "right" })],
          netRow("Gross Earnings", grossEarnings),
          netRow("Total Deductions", totalDeductions),
          netRow("Total Reimbursements", reimbursement),
          netRow("Total Net Payable", a.net, true),
        ],
      ),
      table(
        [WIDTH],
        [
          [b(`Total Net Payable ${rupees(a.net)} (${amountInWords(a.net)})`, { alignment: "center" })],
          [{ text: "**Total Net Payable = Gross Earnings - Total Deductions + Total Reimbursements", alignment: "center" }],
          ...(p.note ? [[{ text: `Note: ${p.note}`, alignment: "center" }]] : []),
        ],
      ),
    ],
  };
  const file = `Payslip ${p.month} ${employee.name}`.replace(/[^\p{L}\p{N} ._-]/gu, "");
  pdfMake.createPdf(doc, undefined, FONTS, vfs).download(`${file}.pdf`);
};
